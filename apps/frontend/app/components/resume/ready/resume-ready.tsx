import { ResumePageMain } from '@/app/components/resume/resume-page-main';
import type { GetResumeOutput } from '@/lib/types/resumes';

import { ResumeSection } from './resume-section';

/** Shows the finished resume, naming any repository that was left out as unreadable. */
export function ResumeReady({ resume }: { resume: GetResumeOutput }) {
  const { headline, summary, skillGroups, projects, repositories } = resume;
  const failedRepositories = repositories.filter(
    ({ status }) => status === 'FAILED',
  );

  return (
    <ResumePageMain>
      <div className="flex flex-col gap-8 p-6 sm:p-10">
        {failedRepositories.length > 0 && (
          <div className="border-warning flex flex-col gap-2 rounded-lg border p-4 text-sm">
            <p className="text-foreground">
              We couldn’t read these repositories, so they are not in this
              resume. To include them, create a new resume.
            </p>
            <ul className="text-muted flex flex-col gap-1">
              {failedRepositories.map((repository) => (
                <li key={repository.id} className="wrap-anywhere">
                  {repository.repoFullName}
                </li>
              ))}
            </ul>
          </div>
        )}

        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          {headline ?? 'Your resume'}
        </h1>

        {summary && (
          <ResumeSection title="Summary">
            <p className="text-foreground leading-relaxed">{summary}</p>
          </ResumeSection>
        )}

        {skillGroups.length > 0 && (
          <ResumeSection title="Skills">
            <dl className="flex flex-col gap-2">
              {skillGroups.map((group) => (
                <div key={group.id}>
                  <dt className="text-foreground font-medium">{group.title}</dt>
                  <dd className="text-muted">{group.skills.join(', ')}</dd>
                </div>
              ))}
            </dl>
          </ResumeSection>
        )}

        {projects.length > 0 && (
          <ResumeSection title="Projects">
            {projects.map((project) => (
              <article key={project.id} className="flex flex-col gap-2">
                <h3 className="text-foreground font-medium">{project.name}</h3>
                {project.description && (
                  <p className="text-foreground">{project.description}</p>
                )}
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent text-sm wrap-anywhere underline"
                  >
                    {project.repoUrl}
                  </a>
                )}
                {project.tools.length > 0 && (
                  <p className="text-muted text-sm">
                    {project.tools.join(', ')}
                  </p>
                )}
                <ul className="text-foreground flex list-disc flex-col gap-1 pl-5">
                  {project.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </article>
            ))}
          </ResumeSection>
        )}
      </div>
    </ResumePageMain>
  );
}
