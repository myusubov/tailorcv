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
- The Redis `idempotency()` middleware was deleted on 2026-11-20. A POST that creates a row stores the client's idempotency key on that row, as resume creation does (onboarding ADR 0002).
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

### Pattern: Frontend Data Fetching (React Query)

**When:** Adding a GET request to display data from the backend
**Canonical example:** `apps/frontend/lib/http/github-client.ts`

```typescript
// 1. Define query hook in lib/http/{entity}-client.ts
export const useEntitiesQuery = defineQuery<void, Entity[]>({
  path: '/api/entity',
  keyPrefix: 'entities',
  queryDefaults: { staleTime: 1000 * 60 * 5 },
});

// With dynamic params:
export const useEntityDetailsQuery = defineQuery<{ id: string }, EntityDetails>(
  {
    path: ({ id }) => `/api/entity/${id}`,
    keyPrefix: 'entity-details',
    dynamicParts: ({ id }) => [id],
  },
);
```

**Key rules:**

- All GET requests use `defineQuery` -- never raw `fetch` or `useQuery`
- Query hooks go in `lib/http/`, DAL fetchers in `lib/data/`
- API routes (`app/api/`) are thin GET proxies to the backend -- no mutations
- Types live in `lib/types/{entity}.ts`, not alongside components

---

### Pattern: Frontend Mutations (Server Actions)

**When:** Any create, update, or delete operation
**Canonical example:** `apps/frontend/lib/actions/github.actions.ts`

```typescript
// 1. Define action in lib/actions/{entity}.actions.ts
'use server';
import { defineAction } from './_action';

export const createEntityAction = defineAction<CreateInput, CreateOutput>({
  method: 'POST',
  path: 'entity',
  keyPrefix: 'entities', // auto-revalidates this cache tag
  revalidate: { fromKey: false },
});

// With dynamic path:
export const deleteEntityAction = defineAction<{ id: string }, null>({
  method: 'DELETE',
  path: ({ id }) => `entity/${id}`,
  keyPrefix: 'entities',
  revalidate: { fromKey: false },
});
```

**Key rules:**

- NEVER use `fetch` for mutations -- always `defineAction` + `useActionMutation`
- Mutations are NEVER allowed in API routes -- Server Actions only
- `keyPrefix` auto-revalidates the matching React Query cache

---

### Pattern: Mutation Handling in Components

**When:** Calling a Server Action from a component
**Canonical example:** `apps/frontend/lib/hooks/use-action-mutation.ts`

```typescript
const { mutate } = useActionMutation(createEntityAction, {
  onSuccess: (data) => {
    /* optimistic cache update */
  },
  showErrorToast: true,
  successMessage: 'Created successfully',
  form: formInstance, // optional: auto-maps validation errors to fields
});
```

**Key rules:**

- Always use `useActionMutation` -- never raw `useMutation` with server actions
- Use `useQueryCache` hook for cache manipulation instead of scattered `setQueryData`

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

// Frontend: showErrorToast() for manual errors, useActionMutation handles auto
showErrorToast(error);
```

**Key rules:**

- Backend has a global error handler middleware that catches `AppError`, `ZodError`, Prisma errors, and Octokit `RequestError`s
- All API responses follow: `{ success: boolean, data?, error?: { message, code, details }, meta: { timestamp, requestId } }`
- `ErrorCode` enum lives in `packages/shared` -- use it everywhere
- An `UNAUTHORIZED` error from any query or action is handled once in `QueryProvider` (redirect to sign-in); do not handle it per call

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

| Utility                             | Location                                         | Purpose                                                        |
| ----------------------------------- | ------------------------------------------------ | -------------------------------------------------------------- |
| `defineQuery`                       | `apps/frontend/lib/http/define-query.ts`         | Wraps React Query for GET requests                             |
| `defineAction`                      | `apps/frontend/lib/actions/_action.ts`           | Wraps Server Actions for mutations                             |
| `useActionMutation`                 | `apps/frontend/lib/hooks/use-action-mutation.ts` | Centralized mutation handler with toasts + form errors         |
| `useQueryCache`                     | `apps/frontend/lib/hooks/use-query-cache.ts`     | Cache operations (setData, list.add/remove/update, invalidate) |
| `backendRequest`                    | `apps/frontend/lib/api/index.ts`                 | Server-only HTTP client to backend                             |
| `defineGet`                         | `apps/frontend/lib/data/`                        | Server-only data fetcher (used by defineQuery)                 |
| `successResponse`                   | `apps/backend/src/utils/response.ts`             | Standardized success response wrapper                          |
| `AppError`                          | `apps/backend/src/utils/AppError.ts`             | Typed error class with ErrorCode                               |
| `openSseStream`, `sendSseMessage`   | `apps/backend/src/utils/sse.ts`                  | Opens a server-sent event stream and writes one `data:` event  |
| `showErrorToast`                    | `apps/frontend/lib/utils/error-toast.tsx`        | HeroUI toast for API errors                                    |
| `deepMerge`                         | `packages/shared/src/utils/deepMerge.ts`         | Deep object merge                                              |
| `makeRepo`                          | `apps/backend/src/test-utils/analyzed-repository.ts` | Builds an analyzed repository for backend tests            |

## Cross-Project Workflows

### Adding a New CRUD Endpoint (Backend -> Frontend)

1. **Shared:** Add/update types in `packages/shared/src/types/` if needed
2. **Backend:** Create input types in `src/types/{entity}.ts`
3. **Backend:** Create service in `src/services/{entity}.service.ts`
4. **Backend:** Create controller in `src/controllers/{entity}.controller.ts`
5. **Backend:** Create router in `src/routes/{entity}.router.ts`, mount in `routes/index.ts`
6. **Backend:** Add Zod validation schema in `src/schemas/` if needed
7. **Frontend:** Create proxy API route in `app/api/{entity}/route.ts` (GET only)
8. **Frontend:** Create DAL fetcher in `lib/data/{entity}.ts`
9. **Frontend:** Create query hook in `lib/http/{entity}-client.ts`
10. **Frontend:** Create server actions in `lib/actions/{entity}.actions.ts`
11. **Frontend:** Add frontend types in `lib/types/{entity}.ts`
12. **Verify:** Run `npx tsc --noEmit` in both apps

## Naming Conventions

| Thing                    | Convention                              | Example                         |
| ------------------------ | --------------------------------------- | ------------------------------- |
| Backend controllers      | `{verb}{Entity}Controller`              | `listBaseResumesController`     |
| Backend services         | `{verb}{Entity}`                        | `createBaseResume`              |
| Backend routes           | `{entity}Router`                        | `resumesRouter`                 |
| Backend route files      | `{entity}.router.ts`                    | `resumes.router.ts`             |
| Backend controller files | `{entity}.controller.ts`                | `resumes.controller.ts`         |
| Backend service files    | `{entity}.service.ts`                   | `resumes.service.ts`            |
| Backend type files       | `{entity}.ts` in `src/types/`           | `resumes.ts`                    |
| Frontend query hooks     | `use{Entity}Query`                      | `useGithubReposQuery`           |
| Frontend cache hooks     | `use{Entity}Cache`                      | none yet                        |
| Frontend actions         | `{verb}{Entity}Action`                  | `analyzeGithubReposAction`      |
| Frontend action files    | `{entity}.actions.ts`                   | `github.actions.ts`             |
| Frontend type files      | `{entity}.ts` in `lib/types/`           | `resumes.ts`                    |
| Components               | PascalCase, feature-grouped             | `OnboardingForm`                |
| Hooks                    | `use-{name}.ts` (kebab-case file)       | `use-action-mutation.ts`        |
| Feature flow hooks       | `use-{feature}-flow.ts`                 | `use-login-flow.ts`             |
| Frontend colocated tests | `{name}.test.ts(x)` beside feature code | `use-login-flow.test.tsx`       |
| API routes               | kebab-case paths                        | `/api/github/repos`             |
