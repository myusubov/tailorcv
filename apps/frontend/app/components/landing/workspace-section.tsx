import { AssetSlot } from './asset-slot';
import { InProgressHeading } from './in-progress-tag';
import { WORKSPACE_PAGES } from './landing-content';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_SECTION,
} from './landing-styles';

/** Renders the planned editor and the Resumes, Projects and Settings pages. */
export function WorkspaceSection() {
  return (
    <section aria-labelledby="workspace-title" className={LANDING_SECTION}>
      <div className={LANDING_CONTAINER}>
        <div className="max-w-176">
          <InProgressHeading id="workspace-title">
            Every version in one place.
          </InProgressHeading>
          <p className={`${LANDING_BODY} mt-6`}>
            Your first resume is a starting point. Edit it, make a tailored copy
            for each job, and keep them all together.
          </p>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-center">
          <AssetSlot
            assetId="editor"
            sizes="(min-width: 1024px) 66vw, 100vw"
            className="lg:col-span-8"
          />
          <div className="lg:col-span-4">
            <h3 className="text-[1.375rem] leading-tight font-semibold text-landing-ink">
              The editor
            </h3>
            <p className={`${LANDING_BODY} mt-3`}>
              Sections on the left, the finished page on the right, updating as
              you type. Changes save on their own.
            </p>
            <p className={`${LANDING_BODY} mt-3`}>
              Nine standard sections: contact, headline, summary, skills,
              projects, experience, education, certifications and spoken
              languages. Re-order them, leave optional ones empty, and export a
              PDF as often as you like.
            </p>
          </div>
        </div>

        <ul className="mt-20 grid gap-14 md:grid-cols-3 md:gap-8">
          {WORKSPACE_PAGES.map((page) => (
            <li key={page.title}>
              <AssetSlot
                assetId={page.assetId}
                sizes="(min-width: 768px) 33vw, 100vw"
              />
              <h3 className="mt-6 text-xl font-semibold text-landing-ink">
                {page.title}
              </h3>
              <p className={`${LANDING_BODY} mt-2`}>{page.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
