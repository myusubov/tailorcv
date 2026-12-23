'use client';

import { Accordion } from '@heroui/react';

import { FAQS } from './landing-content';
import {
  LANDING_CONTAINER,
  LANDING_HEADING,
  LANDING_SECTION,
} from './landing-styles';

/** Renders the landing FAQ as a HeroUI accordion. */
export function QuestionsSection() {
  return (
    <section
      id="questions"
      aria-labelledby="questions-title"
      className={`${LANDING_SECTION} bg-landing-paper scroll-mt-16`}
    >
      <div
        className={`${LANDING_CONTAINER} grid gap-10 lg:grid-cols-12 lg:gap-10`}
      >
        <h2
          id="questions-title"
          className={`${LANDING_HEADING} lg:sticky lg:top-28 lg:col-span-4 lg:self-start`}
        >
          Questions
        </h2>

        <Accordion className="border-landing-ink border-t-2 lg:col-span-8">
          {FAQS.map((faq) => (
            <Accordion.Item key={faq.question}>
              <Accordion.Heading>
                <Accordion.Trigger>
                  {faq.question}
                  <Accordion.Indicator />
                </Accordion.Trigger>
              </Accordion.Heading>
              <Accordion.Panel>
                <Accordion.Body>{faq.answer}</Accordion.Body>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
