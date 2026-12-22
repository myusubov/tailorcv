import { NextResponse } from 'next/server';

import { getGithubRepos } from '@/lib/data/github';

export async function GET() {
  const result = await getGithubRepos();
  return NextResponse.json(result, { status: result.status });
}
