import { NextResponse } from 'next/server';

import { listResumes } from '@/lib/data/resumes';

/** Lets the browser refetch the user's resumes, passing the backend's status through. */
export async function GET() {
  const result = await listResumes();

  return NextResponse.json(result, { status: result.status });
}
