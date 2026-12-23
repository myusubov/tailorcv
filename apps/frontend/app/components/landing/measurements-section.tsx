import { MEASUREMENTS } from './landing-content';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_HEADING,
  LANDING_SECTION,
} from './landing-styles';

function MeasurementValue({
  row,
}: {
  row: (typeof MEASUREMENTS)[number];
}) {
  switch (row.kind) {
    case 'text':
      return row.value;
    case 'areas':
      return (
        <ul className="flex flex-col gap-1">
          {row.areas.map((area) => (
            <li
              key={area.path}
              className="flex flex-wrap items-baseline gap-x-3"
            >
              <span>{area.name}</span>
              <code className="font-landing-mono text-[0.8125rem] text-landing-ink-muted">
                {area.path}
              </code>
            </li>
          ))}
        </ul>
      );
    case 'paths':
      return (
        <ul className="flex flex-col gap-1">
          {row.paths.map((path) => (
            <li key={path}>
              <code className="font-landing-mono text-[0.8125rem] break-all">
                {path}
              </code>
            </li>
          ))}
        </ul>
      );
  }
}

/** Renders the analyzer's measurement card for a sample repository, shown before any AI step. */
export function MeasurementsSection() {
  return (
    <section aria-labelledby="measure-title" className={LANDING_SECTION}>
      <div
        className={`${LANDING_CONTAINER} grid gap-12 lg:grid-cols-12 lg:gap-10`}
      >
        <div className="lg:col-span-5">
          <h2 id="measure-title" className={LANDING_HEADING}>
            It measures before it writes.
          </h2>
          <p className={`${LANDING_BODY} mt-6 max-w-[34rem]`}>
            Before any AI is involved, TailorCV maps each repository from its
            file tree: what kind of project it is, its stack, the parts that
            matter, and how it’s tested and shipped. Then it reads a short list
            of key files.
          </p>
          <p className={`${LANDING_BODY} mt-4 max-w-136`}>
            The resume is written from these measurements, so what it says
            about a project comes from the project.
          </p>
        </div>

        <figure className="lg:col-span-7">
          <div className="border border-landing-rule bg-landing-sheet">
            <p className="border-b border-landing-rule px-6 py-4 font-landing-mono text-sm font-semibold text-landing-ink">
              ledger-app
            </p>
            <dl className="divide-y divide-dashed divide-landing-rule px-6">
              {MEASUREMENTS.map((row) => (
                <div
                  key={row.label}
                  className="grid gap-1 py-3.5 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-6"
                >
                  <dt className="text-sm text-landing-ink-muted">{row.label}</dt>
                  <dd className="text-[0.9375rem] text-landing-ink">
                    <MeasurementValue row={row} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <figcaption className="mt-3 text-sm text-landing-ink-muted">
            What the analyzer records for a sample repository before the resume
            is written.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
