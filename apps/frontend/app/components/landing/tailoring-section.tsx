import { InProgressHeading } from './in-progress-tag';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_SECTION,
} from './landing-styles';
import { TailoringScene } from './tailoring-scene';

/** Renders the job-description tailoring explanation and its animated scene. */
export function TailoringSection() {
  return (
    <section
      id="tailoring"
      aria-labelledby="tailoring-title"
      className={`${LANDING_SECTION} scroll-mt-16`}
    >
      <div className={LANDING_CONTAINER}>
        <div className="max-w-[44rem]">
          <InProgressHeading id="tailoring-title">
            One resume per job.
          </InProgressHeading>
          <p className={`${LANDING_BODY} mt-6`}>
            Paste a job description and TailorCV makes a new copy of your
            resume fitted to it. The headline names the role, and the skills
            and projects that job cares about move to the top. It works from
            the analysis it already has, so nothing is read from GitHub again.
          </p>
        </div>

        <div className="mt-14">
          <TailoringScene />
        </div>
      </div>
    </section>
  );
}
