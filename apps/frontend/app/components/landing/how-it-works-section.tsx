import { AssetSlot } from './asset-slot';
import { InProgressTag } from './in-progress-tag';
import { STEPS } from './landing-content';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_HEADING,
  LANDING_SECTION,
} from './landing-styles';

/** Renders the three steps from connecting GitHub to exporting a resume. */
export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className={`${LANDING_SECTION} scroll-mt-16`}
    >
      <div className={LANDING_CONTAINER}>
        <h2 id="how-title" className={LANDING_HEADING}>
          How it works
        </h2>

        <ol className="mt-14 grid gap-16 lg:grid-cols-3 lg:gap-10">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col">
              <span
                aria-hidden="true"
                className="landing-display text-[4rem] leading-none text-landing-mark"
              >
                {index + 1}
              </span>
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
                <h3 className="text-[1.375rem] leading-tight font-semibold text-landing-ink">
                  {step.title}
                </h3>
                {step.inProgress ? <InProgressTag /> : null}
              </div>
              <p className={`${LANDING_BODY} mt-3`}>{step.body}</p>
              <AssetSlot
                assetId={step.assetId}
                sizes="(min-width: 1024px) 33vw, 100vw"
                className="mt-8"
              />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
