import { AuthRequiredError, backendFetch } from '@/lib/api/backend';

/**
 * Passes a resume's live progress stream from the backend to the browser.
 * When the browser disconnects, the backend stream is closed too.
 */
export async function GET(
  request: Request,
  ctx: RouteContext<'/api/resumes/[id]/stream'>,
) {
  const { id } = await ctx.params;

  try {
    const response = await backendFetch(
      `resumes/${encodeURIComponent(id)}/stream`,
      {
        signal: request.signal,
      },
    );

    if (!response.ok) {
      return new Response(response.body, { status: response.status });
    }

    return new Response(response.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  } catch (error) {
    const status = error instanceof AuthRequiredError ? 401 : 502;
    return new Response(null, { status });
  }
}
