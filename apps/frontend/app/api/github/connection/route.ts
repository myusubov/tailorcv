import { NextResponse } from 'next/server';

import { getGithubConnection } from '@/lib/data/github';

export async function GET() {
  const result = await getGithubConnection();
  return NextResponse.json(result, { status: result.status });
}
