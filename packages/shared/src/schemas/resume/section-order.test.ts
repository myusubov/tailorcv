import { describe, expect, it } from 'vitest';

import { RESUME_SECTIONS } from '../../types/resume';
import { updateSectionOrderSchema } from './section-order';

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
