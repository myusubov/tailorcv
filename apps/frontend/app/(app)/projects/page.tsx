import type { Metadata } from 'next';

import { ProjectList } from '@/app/components/projects/list/project-list';
import { PageLoadError } from '@/app/components/ui/page-load-error';
import { requireOnboardedUser } from '@/lib/auth/guards';
import { listAnalyses } from '@/lib/data/analyses';

export const metadata: Metadata = { title: 'Projects' };

export default async function ProjectsPage() {
  await requireOnboardedUser();

  const result = await listAnalyses();
  if (!result.ok) {
    return (
      <PageLoadError
        image="/images/errors/unreached-repos.svg"
        title="We couldn’t load your projects"
        description="Something went wrong on our side. Your projects are safe. Wait a moment, then try again."
      />
    );
  }

  return <ProjectList projects={result.data} />;
}
