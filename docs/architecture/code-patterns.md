# Code Patterns

### Pattern: Defining a Backend Route

**When:** Adding any new API endpoint
**Canonical example:** `apps/backend/src/routes/github.router.ts`

```typescript
// 1. Router file: {entity}.router.ts
export const entityRouter = Router();
entityRouter.get('/', requireClerkAuth, listEntitiesController);
entityRouter.post('/', requireClerkAuth, createEntityController);

// 2. Mount in routes/index.ts
router.use('/entity', entityRouter);
```

**Key rules:**

- Always apply `requireClerkAuth` middleware (except health/webhooks)
- No route applies a rate limiter. This is deliberate as of 2026-10-27, and the unused limiters in `middleware/rateLimiter.ts` were deleted on 2026-11-20. Do not add one without the owner's decision.
- The Redis `idempotency()` middleware was deleted on 2026-11-20. A POST that creates a row stores the client's idempotency key on that row, as resume creation and copying do (onboarding ADR 0002).
- Controller functions follow naming: `{verb}{Entity}Controller`

---

### Pattern: Backend Controller + Service

**When:** Implementing business logic for an endpoint
**Canonical example:** `apps/backend/src/controllers/github.controller.ts` (`analyzeGithubRepos`) + `apps/backend/src/services/resume.service.ts`

```typescript
// Controller: extract locals, call service, return response
export const listEntitiesController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const data = await listEntities({ clerkUserId });
    return successResponse(res, data);
  } catch (err) {
    next(err);
  }
};

// Service: typed input object, Prisma queries, throw AppError
export async function listEntities(input: ListEntitiesInput) {
  return prisma.entity.findMany({
    where: { userId: input.clerkUserId },
    select: { id: true, title: true },
    orderBy: { updatedAt: 'desc' },
  });
}
```

**Key rules:**

- Services use single object parameter with a dedicated input type
- Controllers NEVER access Prisma directly -- always go through services
- Parallelize independent DB operations with `Promise.all`
- Throw `AppError` with `ErrorCode` enum from shared package for operational failures

---

### Pattern: Frontend Requests

```
READ    component → lib/queries → /api route  → lib/data    → Express
WRITE   component → lib/queries → lib/actions (Server Action) → Express
PAGE    server component        →               lib/data    → Express
```

| File                              | Job                                                         |
| --------------------------------- | ----------------------------------------------------------- |
| `lib/data/{entity}.ts`            | Server-only reads                                           |
| `lib/actions/{entity}.actions.ts` | Writes, as Server Actions                                   |
| `app/api/.../route.ts`            | Lets the browser reach a read                               |
| `lib/queries/{entity}.queries.ts` | Every query and mutation of one entity                      |
| `lib/query/query-client.ts`       | Rules for all of them: freshness, retry, errors, refetching |

One route handler is not a read: `app/api/github/callback/route.ts` receives GitHub's redirect, which only an API route can do (see the GitHub pipeline [ADR 0004](github-analysis/pipeline/adr/0004-receive-the-github-callback-on-the-frontend.md)).

---

### Pattern: Reading Data

**When:** Showing data from the backend
**Canonical example:** `apps/frontend/lib/queries/github.queries.ts`

```typescript
// 1. lib/data/{entity}.ts -- a server component calls this directly and stops here
import 'server-only';

export function getEntity(id: string) {
  return backendRequest<GetEntityOutput>(`entities/${encodeURIComponent(id)}`);
}

// 2. app/api/entities/[id]/route.ts -- only when the browser needs the data
export async function GET(
  _request: Request,
  { params }: RouteContext<'/api/entities/[id]'>,
) {
  const { id } = await params;
  const result = await getEntity(id);
  return NextResponse.json(result, { status: result.status });
}

// 3. lib/queries/{entity}.queries.ts
export const entityQueries = {
  all: () => ['entities'] as const,
  detail: (id: string) =>
    queryOptions({
      queryKey: [...entityQueries.all(), 'detail', id],
      queryFn: ({ signal }) =>
        unwrap(apiGet<GetEntityOutput>(`/api/entities/${id}`, { signal })),
    }),
};

// 4. Component
const entity = useQuery(entityQueries.detail(id));
const other = useQuery({ ...entityQueries.detail(id), enabled: isReady });
```

**Key rules:**

- Components pass `{entity}Queries` to `useQuery`; they never write a `queryKey` or `queryFn`. ESLint enforces this
- Everything the `queryFn` uses goes in the `queryKey`
- Set each query's `staleTime` by how its data can change outside our mutations, and say how in a comment
- For a first render with data, the server page loads it and the component passes it as `initialData`. Example: `resume/list/resume-list.tsx`
- Functions in `lib/data/` and `lib/actions/` return an `ApiResult` and never throw; `unwrap` turns it into data or an `ApiRequestError`
- Routes need no login check of their own: `backendRequest` returns the 401
- Do not cache user data in Next.js. Its cache key includes the login token, which changes about every minute. Cache in Express with Redis when a page is measured to be slow
- Types live in `lib/types/{entity}.ts`, not alongside components

---

### Pattern: Changing Data

**When:** Any create, update, or delete operation
**Canonical example:** `apps/frontend/lib/queries/github.queries.ts`

```typescript
// 1. lib/actions/{entity}.actions.ts
'use server';

export async function renameEntity({ id, name }: RenameEntityInput) {
  return backendRequest<Entity>(`entities/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { name },
  });
}

// 2. lib/queries/{entity}.queries.ts
export const entityMutations = {
  rename: () =>
    mutationOptions({
      mutationKey: [...entityQueries.all(), 'rename'],
      mutationFn: (input: RenameEntityInput) => unwrap(renameEntity(input)),
      meta: { invalidates: [entityQueries.all()] },
    }),
};

// 3. Component
const rename = useMutation(entityMutations.rename());
rename.mutate({ id, name }, { onSuccess: () => closeDialog() });
```

| `meta` option    | Effect                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `invalidates`    | Queries to refetch after the mutation succeeds or fails. The mutation stays pending until they are fresh   |
| `errorToast`     | `false` when the component shows the error itself. Otherwise a failure shows a toast, with Retry if useful |
| `successMessage` | Toast text on success                                                                                      |

**Key rules:**

- Mutations are NEVER allowed in API routes -- Server Actions only
- Cache work goes in the queries file. Navigation, closing dialogs and other UI reactions go in `mutate(input, { ... })`, which does not run them if the component is gone
- Never spread `{entity}Mutations` with your own `onError`: it would replace the rollback of an optimistic update
- A progress toast is the exception to the rule above: put it in the mutation's own `onMutate` and `onSettled`, so it closes even when the component is gone and shows again on Retry. Example: `duplicate` in `resumes.queries.ts`

---

### Pattern: Optimistic Updates

**When:** The screen should change before the server answers

When only the component that sends the change shows it, read `mutation.variables` while `mutation.isPending`. When several places show it, update the cache:

```typescript
rename: () =>
  mutationOptions({
    mutationKey: [...entityQueries.all(), 'rename'],
    mutationFn: (input: RenameEntityInput) => unwrap(renameEntity(input)),
    onMutate: async ({ id, name }, { client }) => {
      const { queryKey } = entityQueries.detail(id);
      await client.cancelQueries({ queryKey });
      const previous = client.getQueryData(queryKey);
      client.setQueryData(queryKey, (old) => old && { ...old, name });
      return { previous };
    },
    onError: (_error, { id }, onMutateResult, { client }) => {
      client.setQueryData(
        entityQueries.detail(id).queryKey,
        onMutateResult?.previous,
      );
    },
    meta: { invalidates: [entityQueries.all()] },
  }),
```

---

### Pattern: Real-Time Updates

**When:** The server pushes changes, such as resume stages over server-sent events

- Write a pushed value into the cache with `setQueryData(entityQueries.detail(id).queryKey, ...)`, so every component using that query updates. Never keep it in `useState`. Example: `lib/hooks/use-resume-stream.ts`
- When the event only says that something changed, call `invalidateQueries` with the query's key instead

---

### Pattern: Error Handling

**When:** Handling errors across the stack

```typescript
// Backend: throw AppError with ErrorCode enum
throw new AppError({
  message: 'Resume not found',
  errorCode: ErrorCode.NOT_FOUND,
  statusCode: 404,
});

// Frontend: mutations show their own error toast; call this for anything else
showErrorToast(error);
```

**Key rules:**

- Backend has a global error handler middleware that catches `AppError`, `ZodError`, Prisma errors, and Octokit `RequestError`s
- All API responses follow: `{ success: boolean, data?, error?: { message, code, details }, meta: { timestamp, requestId } }`
- `ErrorCode` enum lives in `packages/shared` -- use it everywhere
- An `UNAUTHORIZED` error from any query or action is handled once in `lib/query/query-client.ts` (redirect to sign-in, no toast); do not handle it per call
- A server page that cannot load its data renders the error itself instead of throwing, because in production `error.tsx` gets no status or error code from a server error. Use `PageLoadError` with the page's own picture and text. Example: `app/(app)/resumes/page.tsx`
- A missing resource calls `notFound()`. `error.tsx` is for unexpected crashes, and a layout gate that cannot decide access still throws

---

### Pattern: Frontend Flow Controllers

**When:** Building or refactoring stateful frontend flows such as auth, onboarding, or multi-step forms
**Canonical examples:** `apps/frontend/app/components/auth/register/use-register-flow.ts`, `apps/frontend/app/components/auth/login/use-login-flow.ts`

```typescript
// Route or container component: thin orchestration only
export default function FeaturePage() {
  const flow = useFeatureFlow();

  if (flow.mode === 'verification') {
    return <VerificationView {...flow.verificationViewProps} />;
  }

  return <FeatureFormView {...flow.formViewProps} />;
}

// Flow hook: owns RHF, async handlers, routing, and state transitions
export function useFeatureFlow(): UseFeatureFlowResult {
  const form = useForm<FormValues>({ /* ... */ });
  const [globalError, setGlobalError] = useState('');

  const handleSubmit = form.handleSubmit(async (values) => {
    // async orchestration lives here
  });

  return {
    mode: 'form',
    formViewProps: {
      control: form.control,
      onSubmit: handleSubmit,
      globalError,
    },
  };
}
```

**Key rules:**

- Route components and top-level feature containers should stay thin and only choose which view to render.
- Flow hooks own `react-hook-form`, async orchestration, router/search-param handling, and state-machine transitions.
- When a container would pass several values from the same flow hook into one view, return a grouped view-props object from the hook (for example `formViewProps` or `verificationViewProps`) and spread that object intentionally into the matching view.
- Do not spread an entire flow hook result into a view; expose only the render-safe props for that specific view so internals stay private and prop changes remain localized.
- Presentational view components receive render-safe props only -- no Clerk resources, router instances, or search-param objects.
- Keep flow hooks feature-local inside the same directory as the views they coordinate.
- Add focused colocated Vitest files for the flow hook and thin controller boundary when behavior is stateful enough to regress.

---

### Pattern: Type Placement

**When:** Adding or refactoring TypeScript types, interfaces, or result models
**Canonical examples:** auth flow hooks, E2E helpers, and query/action modules

**Key rules:**

- Keep private single-file types colocated with the function or module that uses them unless a more specific frontend rule applies.
- Frontend shared UI/domain types follow the existing frontend rule: place them under `lib/types/`, never inside component directories.
- Move non-UI helper or module types into a sibling `types.ts` or `*.types.ts` file only when they are reused across multiple files or form part of an exported contract.
- Prefer separating pure decision/result models from browser-automation or side-effectful helpers when a file starts mixing both concerns heavily.
- Do not extract types into separate files by default if they are only used once; unnecessary type splitting harms readability more than it helps.

---

## Key Utilities & Shared Functions

| Utility                           | Location                                             | Purpose                                                       |
| --------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------- |
| `backendRequest`                  | `apps/frontend/lib/api/backend.ts`                   | Server-only JSON request to the backend, returns `ApiResult`  |
| `backendFetch`                    | `apps/frontend/lib/api/backend.ts`                   | Same, but returns the raw response; for streams               |
| `apiGet`                          | `apps/frontend/lib/api/browser.ts`                   | Browser request to one of our own `/api` routes               |
| `unwrap`, `ApiRequestError`       | `apps/frontend/lib/api/result.ts`                    | Turns an `ApiResult` into data or a thrown error              |
| `makeQueryClient`                 | `apps/frontend/lib/query/query-client.ts`            | Rules every query and mutation follows                        |
| `successResponse`                 | `apps/backend/src/utils/response.ts`                 | Standardized success response wrapper                         |
| `AppError`                        | `apps/backend/src/utils/AppError.ts`                 | Typed error class with ErrorCode                              |
| `openSseStream`, `sendSseMessage` | `apps/backend/src/utils/sse.ts`                      | Opens a server-sent event stream and writes one `data:` event |
| `showErrorToast`                  | `apps/frontend/lib/utils/error-toast.tsx`            | HeroUI toast for API errors                                   |
| `RelativeTime`                    | `apps/frontend/app/components/ui/relative-time.tsx`  | "3 minutes ago" that updates every minute                     |
| `deepMerge`                       | `packages/shared/src/utils/deepMerge.ts`             | Deep object merge                                             |
| `makeRepo`                        | `apps/backend/src/test-utils/analyzed-repository.ts` | Builds an analyzed repository for backend tests               |

## Cross-Project Workflows

### Adding a New CRUD Endpoint (Backend -> Frontend)

1. **Shared:** Add/update types in `packages/shared/src/types/` if needed
2. **Backend:** Create input types in `src/types/{entity}.ts`
3. **Backend:** Create service in `src/services/{entity}.service.ts`
4. **Backend:** Create controller in `src/controllers/{entity}.controller.ts`
5. **Backend:** Create router in `src/routes/{entity}.router.ts`, mount in `routes/index.ts`
6. **Backend:** Add Zod validation schema in `src/schemas/` if needed. When a form checks the same body, put the schema in `packages/shared/src/schemas/` and use it in both
7. **Frontend:** Add frontend types in `lib/types/{entity}.ts`
8. **Frontend:** Add the reads to `lib/data/{entity}.ts` and the writes to `lib/actions/{entity}.actions.ts`
9. **Frontend:** Add `app/api/{entity}/route.ts` for each read the browser needs (GET only)
10. **Frontend:** Add the queries and mutations to `lib/queries/{entity}.queries.ts`
11. **Frontend:** Use them in components with `useQuery` and `useMutation`
12. **Verify:** Run `npx tsc --noEmit` in both apps

## Naming Conventions

| Thing                    | Convention                                                                                                                       | Example                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Backend controllers      | `{verb}{Entity}Controller`                                                                                                       | `listBaseResumesController`           |
| Backend services         | `{verb}{Entity}`                                                                                                                 | `createBaseResume`                    |
| Backend routes           | `{entity}Router`                                                                                                                 | `resumesRouter`                       |
| Backend route files      | `{entity}.router.ts`                                                                                                             | `resumes.router.ts`                   |
| Backend controller files | `{entity}.controller.ts`                                                                                                         | `resumes.controller.ts`               |
| Backend service files    | `{entity}.service.ts`                                                                                                            | `resumes.service.ts`                  |
| Backend type files       | `{entity}.ts` in `src/types/`                                                                                                    | `resumes.ts`                          |
| Frontend query files     | `{entity}.queries.ts`                                                                                                            | `github.queries.ts`                   |
| Frontend queries         | `{entity}Queries`, `{entity}Mutations`                                                                                           | `githubQueries.repos()`               |
| Frontend actions         | `{verb}{Entity}`                                                                                                                 | `analyzeGithubRepos`                  |
| Frontend action files    | `{entity}.actions.ts`                                                                                                            | `github.actions.ts`                   |
| Frontend type files      | `{entity}.ts` in `lib/types/`                                                                                                    | `resumes.ts`                          |
| Components               | PascalCase, feature-grouped                                                                                                      | `OnboardingForm`                      |
| Component files          | One component per file, named after it. Its private parts sit in the same feature folder; shared ones go in `app/components/ui/` | `resume/generating/progress-step.tsx` |
| Hooks                    | `use-{name}.ts` (kebab-case file)                                                                                                | `use-resume-stream.ts`                |
| Feature flow hooks       | `use-{feature}-flow.ts`                                                                                                          | `use-login-flow.ts`                   |
| Frontend colocated tests | `{name}.test.ts(x)` beside feature code                                                                                          | `use-login-flow.test.tsx`             |
| API routes               | kebab-case paths                                                                                                                 | `/api/github/repos`                   |
