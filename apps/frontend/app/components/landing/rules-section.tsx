import { RULES } from './landing-content';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_HEADING,
  LANDING_SECTION,
} from './landing-styles';

/** Renders the writing rules every resume request carries, each with a struck-out counter-example. */
export function RulesSection() {
  return (
    <section aria-labelledby="rules-title" className={LANDING_SECTION}>
      <div className={LANDING_CONTAINER}>
        <div className="max-w-[44rem]">
          <h2 id="rules-title" className={LANDING_HEADING}>
            What it’s told never to write.
          </h2>
          <p className={`${LANDING_BODY} mt-6`}>
            The AI writes four sections: headline, summary, skills and
            projects. Every request carries these rules, and you can edit every
            word it writes. Read your resume before you send it all the same.
          </p>
        </div>

        <ul className="mt-14 grid gap-x-10 gap-y-14 md:grid-cols-2">
          {RULES.map((rule) => (
            <li key={rule.title} className="border-t border-landing-ink/70 pt-6">
              <p className="text-[1.1875rem] leading-snug font-medium text-landing-ink-muted">
                <span className="sr-only">An example it won’t write: </span>
                <del className="decoration-landing-ink/70 decoration-2">
                  {rule.example}
                </del>
              </p>
              <h3 className="mt-5 text-[1.375rem] leading-tight font-semibold text-landing-ink">
                {rule.title}
              </h3>
              <p className={`${LANDING_BODY} mt-2 max-w-[36rem]`}>
                {rule.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
