/** Field rules shared by the resume schemas; not exported from the package. */
import { z } from 'zod';

// A browser also breaks a line at `\r`, U+2028 and U+2029, not only at `\n`.
const LINE_BREAK = /[\r\n\u2028\u2029]/;

/** Accepts text that must be filled in and stay on one line. */
export const requiredLineSchema = ({
  emptyMessage,
  maxLength,
}: {
  emptyMessage: string;
  maxLength: number;
}) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    .max(maxLength, `Use ${maxLength} characters or fewer`)
    .refine((value) => !LINE_BREAK.test(value), 'Use a single line');

/** Accepts text that may be emptied; an empty value becomes `null`, not ''. */
export const clearableTextSchema = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `Use ${maxLength} characters or fewer`)
    .transform((value) => value || null)
    .nullable();

/** Accepts the same as `clearableTextSchema`, on one line. */
export const clearableLineSchema = (maxLength: number) =>
  clearableTextSchema(maxLength).refine(
    (value) => !LINE_BREAK.test(value ?? ''),
    'Use a single line',
  );

/** Accepts a month as `YYYY-MM`; an empty value becomes `null`. */
export const clearableMonthSchema = z
  .string()
  .trim()
  .regex(/^(\d{4}-(0[1-9]|1[0-2]))?$/, 'Enter a month and year')
  .transform((value) => value || null)
  .nullable();

/** Accepts a full web link; an empty value becomes `null`. */
export const clearableLinkSchema = z
  .string()
  .trim()
  .max(500, 'Use 500 characters or fewer')
  .refine(
    // `z.url()` alone accepts `javascript:` links, so the start is checked too.
    (value) =>
      value === '' ||
      (/^https?:\/\//i.test(value) && z.url().safeParse(value).success),
    'Enter a full link starting with http:// or https://',
  )
  .transform((value) => value || null)
  .nullable();

/** Accepts a list of short names; ones that differ only in case are repeats. */
export const tagListSchema = (noun: string) =>
  z
    .array(
      z
        .string()
        .trim()
        .min(1, `Enter a ${noun}`)
        .max(50, 'Use 50 characters or fewer'),
    )
    .max(50, `Use 50 ${noun}s or fewer`)
    .refine(
      (tags) =>
        new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length,
      `Add each ${noun} only once`,
    );

/** Accepts the tools of a project or an experience. */
export const toolListSchema = tagListSchema('tool');

/** Accepts the bullet points of a project or an experience. */
export const bulletListSchema = z
  .array(
    requiredLineSchema({
      emptyMessage: 'Enter a bullet point',
      maxLength: 300,
    }),
  )
  .max(6, 'Use 6 bullet points or fewer');

/** Accepts a section's ids in their new order. */
export const idOrderSchema = z.object({
  ids: z.array(z.string().trim().min(1, 'Missing ID')),
});

/** Returns whether an update sends at least one field. */
export const hasAnyField = (body: object) =>
  Object.values(body).some((value) => value !== undefined);
