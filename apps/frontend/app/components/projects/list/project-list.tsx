'use client';

import { useQuery } from '@tanstack/react-query';

import { analysisQueries } from '@/lib/queries/analyses.queries';
import type { ListAnalysesOutput } from '@/lib/types/analyses';

import { ProjectCard } from './project-card';
import { ProjectGrid } from './project-grid';

/** Lists the user's analyzed repositories, starting from the server's copy and refetching. */
export function ProjectList({ projects }: { projects: ListAnalysesOutput }) {
  const { data } = useQuery({
    ...analysisQueries.list(),
    initialData: projects,
  });

  return (
    <ProjectGrid>
      {data.map((project) => (
        <li key={project.id} className="min-w-0">
          <ProjectCard project={project} />
        </li>
      ))}
    </ProjectGrid>
  );
}
