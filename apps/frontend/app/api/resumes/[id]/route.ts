import { NextResponse } from 'next/server';

import { getResume } from '@/lib/data/resumes';

/** Lets the browser refetch a resume, passing the backend's status through. */
export async function GET(
  _request: Request,
  ctx: RouteContext<'/api/resumes/[id]'>,
) {
  const { id } = await ctx.params;
  const result = await getResume(id);

  return NextResponse.json(result, { status: result.status });
}
