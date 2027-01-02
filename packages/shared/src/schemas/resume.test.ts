import { describe, expect, it } from 'vitest';

import { RESUME_SECTIONS } from '../types/resume';
import { baseResumeDataSchema, updateSectionOrderSchema } from './resume';

function createResumeDataWithProjectDates({
  endDate,
  startDate,
}: {
  endDate: string;
  startDate: string;
}) {
  return {
    version: 1,
    contact: {
      firstName: 'Ada',
      lastName: 'Lovelace',
      headline: '',
      email: 'ada@example.com',
      phone: '',
      location: '',
      websiteUrl: '',
      linkedinUrl: '',
      githubUrl: '',
    },
    summary: '',
    skills: [],
    experiences: [],
    projects: [
      {
        id: 'project-1',
        name: 'Compiler Notes',
        role: '',
        startDate,
        endDate,
        isCurrent: false,
        url: '',
        repoUrl: '',
        tech: [],
        bullets: [{ id: 'bullet-1', text: 'Built a working prototype.' }],
      },
    ],
    education: [],
    certifications: [],
    languages: [],
  };
}

describe('baseResumeDataSchema date fields', () => {
  it('accepts full selected dates for resume project ranges', () => {
    const result = baseResumeDataSchema.safeParse(
      createResumeDataWithProjectDates({
        startDate: '2026-04-20',
        endDate: '2026-05-12',
      }),
    );

    expect(result.success).toBe(true);
  });

  it('rejects impossible calendar dates', () => {
    const impossibleDates = ['2026-02-29', '2026-02-31', '2026-04-31'];

    for (const startDate of impossibleDates) {
      const result = baseResumeDataSchema.safeParse(
        createResumeDataWithProjectDates({
          startDate,
          endDate: '2026-05-12',
        }),
      );

      expect(result.success).toBe(false);
    }
  });

  it('accepts leap-day full dates when the year is valid', () => {
    const result = baseResumeDataSchema.safeParse(
      createResumeDataWithProjectDates({
        startDate: '2024-02-29',
        endDate: '2024-03-12',
      }),
    );

    expect(result.success).toBe(true);
  });
});

describe('updateSectionOrderSchema', () => {
  it('accepts every section once in a new sectionOrder', () => {
    const result = updateSectionOrderSchema.safeParse({
      sectionOrder: [...RESUME_SECTIONS].reverse(),
    });

    expect(result.success).toBe(true);
  });

  it('refuses a sectionOrder with a name that is not a section', () => {
    const result = updateSectionOrderSchema.safeParse({
      sectionOrder: [...RESUME_SECTIONS.slice(1), 'hobbies'],
    });

    expect(result.success).toBe(false);
  });

  it('refuses nine names where one section repeats and another is missing', () => {
    const remaining = RESUME_SECTIONS.slice(1);
    const result = updateSectionOrderSchema.safeParse({
      sectionOrder: [...remaining, remaining[0]],
    });

    expect(result.success).toBe(false);
  });

  it('refuses a sectionOrder of eight sections with no repeats', () => {
    const result = updateSectionOrderSchema.safeParse({
      sectionOrder: RESUME_SECTIONS.slice(1),
    });

    expect(result.success).toBe(false);
  });
});
