import { NextResponse } from 'next/server';

import { listAnalyses } from '@/lib/data/analyses';

/** Lets the browser refetch the user's analyzed repositories, passing the backend's status through. */
export async function GET() {
  const result = await listAnalyses();

  return NextResponse.json(result, { status: result.status });
}
