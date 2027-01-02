import { z } from 'zod';

import { RESUME_SECTIONS } from '../types/resume';
import type {
  CreateCertificationRequestBody,
  CreateEducationRequestBody,
  CreateExperienceRequestBody,
  CreateLanguageRequestBody,
  CreateProjectRequestBody,
  CreateSkillGroupRequestBody,
  PatchResumeRequestBody,
  RenameResumeRequestBody,
  ReorderCertificationsRequestBody,
  ReorderEducationsRequestBody,
  ReorderExperiencesRequestBody,
  ReorderLanguagesRequestBody,
  ReorderProjectsRequestBody,
  ReorderSkillGroupsRequestBody,
  UpdateCertificationRequestBody,
  UpdateEducationRequestBody,
  UpdateExperienceRequestBody,
  UpdateLanguageRequestBody,
  UpdateProjectRequestBody,
  UpdateSectionOrderRequestBody,
  UpdateSkillsRequestBody,
} from '../types/resume';

/**
 * SHARED CONSTANTS & HELPERS
 */
const dateFormatRegex = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;

const isValidResumeDate = (value: string) => {
  if (!dateFormatRegex.test(value)) return false;

  const [, month, day] = value.split('-');
  if (!month || !day) return true;

  const date = new Date(`${value}T00:00:00.000Z`);
  return date.toISOString().slice(0, 10) === value;
};

const dateSchema = z
  .string()
  .trim()
  .describe('Date in YYYY-MM-DD, YYYY-MM, or YYYY format.')
  .refine(
    isValidResumeDate,
    'Please enter a valid date in YYYY-MM-DD, YYYY-MM, or YYYY format (e.g., 2024-05-20)',
  );

const idSchema = z.string().trim().min(1, 'Missing ID');
const urlSchema = z.string().trim().nullable();

const optionalStringSchema = (message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .or(z.literal(''))
    .transform((val) => val || null)
    .nullish();

/**
 * AI-FRIENDLY SCHEMAS (No transforms, no refinements)
 * These are used as the 'response_format' for OpenAI.
 */
const pureStringSchema = z.string().trim().nullable();
const pureUrlSchema = z
  .string()
  .describe('A valid URL')
  .or(z.literal(''))
  .nullable();

const contactPureShape = {
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  headline: pureStringSchema,
  email: z.string().describe('A valid email address'),
  phone: pureStringSchema,
  location: pureStringSchema,
  websiteUrl: pureUrlSchema,
  linkedinUrl: pureUrlSchema,
  githubUrl: pureUrlSchema,
};

const skillPureShape = {
  id: idSchema,
  name: z.string().trim().min(1, 'Skill name is required'),
  category: pureStringSchema,
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).nullable(),
};

const bulletPureShape = {
  id: idSchema,
  text: z.string().trim().min(1, 'Bullet point text is required'),
};

const experiencePureShape = {
  id: idSchema,
  company: z.string().trim().min(1, 'Company is required'),
  title: z.string().trim().min(1, 'Job title is required'),
  location: pureStringSchema,
  startDate: dateSchema,
  endDate: dateSchema.nullable(),
  isCurrent: z.boolean().nullable(),
  tech: z.array(z.string().trim().min(1, 'Tech name is required')).nullable(),
  bullets: z.array(z.object(bulletPureShape).strict()),
};

const projectPureShape = {
  id: idSchema,
  name: z.string().trim().min(1, 'Project name is required'),
  role: pureStringSchema,
  startDate: dateSchema.nullable(),
  endDate: dateSchema.nullable(),
  isCurrent: z.boolean().nullable(),
  url: pureUrlSchema,
  repoUrl: pureUrlSchema,
  tech: z.array(z.string().trim().min(1, 'Tech name is required')).nullable(),
  bullets: z.array(z.object(bulletPureShape).strict()),
};

const educationPureShape = {
  id: idSchema,
  school: z.string().trim().min(1, 'School name is required'),
  degree: pureStringSchema,
  field: pureStringSchema,
  location: pureStringSchema,
  startDate: dateSchema.nullable(),
  endDate: dateSchema.nullable(),
  grade: z.string().trim().nullish(),
  notes: z.string().trim().nullish(),
  isCurrent: z.boolean().nullable(),
};

const certificationPureShape = {
  id: idSchema,
  name: z.string().trim().min(1, 'Certification name is required'),
  issuer: pureStringSchema,
  date: dateSchema.nullable(),
  url: urlSchema,
};

const languagePureShape = {
  id: idSchema,
  name: z.string().trim().min(1, 'Language is required'),
  level: pureStringSchema,
};

/**
 * This version of the schema is guaranteed to be JSON-Schema compatible.
 * Use this for OpenAI's zodResponseFormat.
 */
export const openAiResumeSchema = z.object({
  version: z.literal(1),
  contact: z.object(contactPureShape).strict(),
  summary: pureStringSchema,
  skills: z.array(z.object(skillPureShape).strict()),
  experiences: z.array(z.object(experiencePureShape).strict()),
  projects: z.array(z.object(projectPureShape).strict()),
  education: z.array(z.object(educationPureShape).strict()).nullable(),
  certifications: z.array(z.object(certificationPureShape).strict()).nullish(),
  languages: z.array(z.object(languagePureShape).strict()).nullish(),
});

/**
 * 1. BASE RESUME DATA SCHEMA
 * This is the structure stored in the database and generated by AI.
 */
export const baseResumeDataSchema = z.object({
  version: z.literal(1),
  contact: z
    .object({
      firstName: z.string().trim().min(1, 'First name is required'),
      lastName: z.string().trim().min(1, 'Last name is required'),
      headline: optionalStringSchema('Headline cannot be empty'),
      email: z
        .string()
        .email({ message: 'Please enter a valid email address' }),
      phone: optionalStringSchema('Phone number cannot be empty'),
      location: optionalStringSchema('Location cannot be empty'),
      websiteUrl: z
        .url({ message: 'Invalid website URL' })
        .regex(
          /^(https?:\/\/)?(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
          {
            message: 'Must be a valid website URL',
          },
        )
        .or(z.literal(''))
        .transform((val) => val || null)
        .nullish(),
      linkedinUrl: z
        .url({ message: 'Invalid LinkedIn URL' })
        .regex(/(?:https?:\/\/)?(?:www\.)?linkedin\.com/, {
          message: 'Must be a valid LinkedIn URL',
        })
        .or(z.literal(''))
        .transform((val) => val || null)
        .nullish(),
      githubUrl: z
        .url({ message: 'Invalid GitHub URL' })
        .regex(/(?:https?:\/\/)?(?:www\.)?github\.com/, {
          message: 'Must be a valid GitHub URL',
        })
        .or(z.literal(''))
        .transform((val) => val || null)
        .nullish(),
    })
    .strict(),
  summary: optionalStringSchema('Summary cannot be empty'),
  skills: z.array(
    z
      .object({
        id: idSchema,
        name: z.string().trim().min(1, 'Skill name is required'),
        category: optionalStringSchema('Category cannot be empty'),
        level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).nullish(),
      })
      .strict(),
  ),
  experiences: z.array(
    z
      .object({
        id: idSchema,
        company: z.string().trim().min(1, 'Company is required'),
        title: z.string().trim().min(1, 'Job title is required'),
        location: optionalStringSchema('Location cannot be empty'),
        startDate: dateSchema,
        endDate: dateSchema.nullish(),
        isCurrent: z.boolean().nullish(),
        tech: z
          .array(z.string().trim().min(1, 'Tech name is required'))
          .nullish(),
        bullets: z.array(
          z
            .object({
              id: idSchema,
              text: z.string().trim().min(1, 'Bullet point text is required'),
            })
            .strict(),
        ),
      })
      .strict()
      .superRefine((data, ctx) => {
        // If isCurrent, startDate is required
        if (data.isCurrent && !data.startDate) {
          ctx.addIssue({
            code: 'custom',
            message: 'Start date is required for current positions',
            path: ['startDate'],
          });
        }
        // If endDate exists, startDate is required
        if (data.endDate && !data.startDate) {
          ctx.addIssue({
            code: 'custom',
            message: 'Start date is required if end date is present',
            path: ['startDate'],
          });
        }
        // If startDate exists and not current, endDate is required
        if (data.startDate && !data.isCurrent && !data.endDate) {
          ctx.addIssue({
            code: 'custom',
            message: 'End date is required (or check "I currently work here")',
            path: ['endDate'],
          });
        }
        // Validate date range: startDate must be before or equal to endDate
        if (data.startDate && data.endDate) {
          if (data.startDate > data.endDate) {
            ctx.addIssue({
              code: 'custom',
              message: 'End date must be after start date',
              path: ['endDate'],
            });
          }
        }
      }),
  ),
  projects: z.array(
    z
      .object({
        id: idSchema,
        name: z.string().trim().min(1, 'Project name is required'),
        role: optionalStringSchema('Project role cannot be empty'),
        startDate: dateSchema.nullish(),
        endDate: dateSchema.nullish(),
        isCurrent: z.boolean().nullish(),
        url: z
          .url({ message: 'Invalid project URL' })
          .regex(
            /^(https?:\/\/)?(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
            {
              message: 'Must be a valid URL',
            },
          )
          .or(z.literal(''))
          .transform((val) => val || null)
          .nullish(),
        repoUrl: z
          .url({ message: 'Invalid repository URL' })
          .regex(/(?:https?:\/\/)?(?:www\.)?github\.com/, {
            message: 'Must be a valid GitHub URL',
          })
          .or(z.literal(''))
          .transform((val) => val || null)
          .nullish(),
        tech: z
          .array(z.string().trim().min(1, 'Tech name is required'))
          .nullish(),
        bullets: z.array(
          z
            .object({
              id: idSchema,
              text: z.string().trim().min(1, 'Bullet point text is required'),
            })
            .strict(),
        ),
      })
      .strict()
      .superRefine((data, ctx) => {
        // If isCurrent, startDate is required
        if (data.isCurrent && !data.startDate) {
          ctx.addIssue({
            code: 'custom',
            message: 'Start date is required for active projects',
            path: ['startDate'],
          });
        }
        // If endDate exists, startDate is required
        if (data.endDate && !data.startDate) {
          ctx.addIssue({
            code: 'custom',
            message: 'Start date is required if end date is present',
            path: ['startDate'],
          });
        }
        // If startDate exists and not current, endDate is required
        if (data.startDate && !data.isCurrent && !data.endDate) {
          ctx.addIssue({
            code: 'custom',
            message:
              'End date is required (or check "I am currently working on this")',
            path: ['endDate'],
          });
        }
        // Validate date range: startDate must be before or equal to endDate
        if (data.startDate && data.endDate) {
          if (data.startDate > data.endDate) {
            ctx.addIssue({
              code: 'custom',
              message: 'End date must be after start date',
              path: ['endDate'],
            });
          }
        }
      }),
  ),
  education: z
    .array(
      z
        .object({
          id: idSchema,
          school: z
            .string({ error: 'Please enter your school or institution name' })
            .trim()
            .min(1, 'Please enter your school or institution name'),
          degree: optionalStringSchema('Degree cannot be empty'),
          field: optionalStringSchema('Field of study cannot be empty'),
          location: optionalStringSchema('Location cannot be empty'),
          startDate: dateSchema.nullish(),
          endDate: dateSchema.nullish(),
          grade: optionalStringSchema('Grade cannot be empty'),
          notes: z.string().trim().nullish(),
          isCurrent: z.boolean().nullish(),
        })
        .strict()
        .superRefine((data, ctx) => {
          // If startDate exists and not current, endDate is required
          if (data.startDate && !data.isCurrent && !data.endDate) {
            ctx.addIssue({
              code: 'custom',
              message:
                'Graduation date is required (or check "I am currently studying here")',
              path: ['endDate'],
            });
          }
          // Validate date range: startDate must be before or equal to endDate
          if (data.startDate && data.endDate) {
            if (data.startDate > data.endDate) {
              ctx.addIssue({
                code: 'custom',
                message: 'Graduation date must be after start date',
                path: ['endDate'],
              });
            }
          }
        }),
    )
    .nullish(),
  certifications: z
    .array(
      z
        .object({
          id: idSchema,
          name: z.string().trim().min(1, 'Certification name is required'),
          issuer: optionalStringSchema('Issuer cannot be empty'),
          date: dateSchema.nullish(),
          url: urlSchema,
        })
        .strict(),
    )
    .nullish(),
  languages: z
    .array(
      z
        .object({
          id: idSchema,
          name: z.string().trim().min(1, 'Language is required'),
          level: optionalStringSchema('Proficiency level cannot be empty'),
        })
        .strict(),
    )
    .nullish(),
});

export type BaseResumeData = z.infer<typeof baseResumeDataSchema>;

// Onboarding schema removed in favor of single source of truth (baseResumeDataSchema)

/**
 * 3. COMPATIBILITY EXPORTS
 */
// Exported type for the pure schema
export type OpenAiResumeData = z.infer<typeof openAiResumeSchema>;

// The rename form shows these messages; the backend returns them in its error details.
export const renameResumeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a name')
    .max(100, 'Use 100 characters or fewer'),
}) satisfies z.ZodType<RenameResumeRequestBody>;

// An empty value becomes `null`, so a cleared field is not stored as ''.
const clearableTextSchema = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `Use ${maxLength} characters or fewer`)
    .transform((value) => value || null)
    .nullable();

// A browser also breaks a line at `\r`, U+2028 and U+2029, not only at `\n`.
const LINE_BREAK = /[\r\n\u2028\u2029]/;

const requiredLineSchema = ({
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

const hasAnyField = (body: object) =>
  Object.values(body).some((value) => value !== undefined);

const idOrderSchema = z.object({
  ids: z.array(idSchema),
});

// A list of short names; ones that differ only in case are repeats.
const tagListSchema = (noun: string) =>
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

const skillGroupTitleSchema = requiredLineSchema({
  emptyMessage: 'Enter a title',
  maxLength: 50,
});

const skillListSchema = tagListSchema('skill').min(1, 'Add at least one skill');

/** Validates a new skill group; skills that differ only in case are duplicates. */
export const createSkillGroupSchema = z.object({
  title: skillGroupTitleSchema,
  skills: skillListSchema,
}) satisfies z.ZodType<CreateSkillGroupRequestBody>;

/** Validates a new project, which is created with only its name. */
export const createProjectSchema = z.object({
  name: requiredLineSchema({ emptyMessage: 'Enter a name', maxLength: 100 }),
}) satisfies z.ZodType<CreateProjectRequestBody>;

const clearableLineSchema = (maxLength: number) =>
  clearableTextSchema(maxLength).refine(
    (value) => !LINE_BREAK.test(value ?? ''),
    'Use a single line',
  );

const clearableMonthSchema = z
  .string()
  .trim()
  .regex(/^(\d{4}-(0[1-9]|1[0-2]))?$/, 'Enter a month and year')
  .transform((value) => value || null)
  .nullable();

// `z.url()` alone accepts `javascript:` links, so the start is checked too.
const clearableLinkSchema = z
  .string()
  .trim()
  .max(500, 'Use 500 characters or fewer')
  .refine(
    (value) =>
      value === '' ||
      (/^https?:\/\//i.test(value) && z.url().safeParse(value).success),
    'Enter a full link starting with http:// or https://',
  )
  .transform((value) => value || null)
  .nullable();

const bulletSchema = requiredLineSchema({
  emptyMessage: 'Enter a bullet point',
  maxLength: 300,
});

const toolListSchema = tagListSchema('tool');

const courseListSchema = tagListSchema('course');

const bulletListSchema = z
  .array(bulletSchema)
  .max(6, 'Use 6 bullet points or fewer');

/**
 * Validates a change to one project; at least one field must be sent. An
 * omitted field stays as it is and an empty one is cleared. The service checks
 * the dates against each other.
 */
export const updateProjectSchema = createProjectSchema
  .partial()
  .extend({
    description: clearableLineSchema(200).optional(),
    role: clearableLineSchema(100).optional(),
    organization: clearableLineSchema(100).optional(),
    startDate: clearableMonthSchema.optional(),
    endDate: clearableMonthSchema.optional(),
    bullets: bulletListSchema.optional(),
    tools: toolListSchema.optional(),
    repoUrl: clearableLinkSchema.optional(),
    liveUrl: clearableLinkSchema.optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateProjectRequestBody>;

/** Validates a new project order; the service checks the ids themselves. */
export const reorderProjectsSchema =
  idOrderSchema satisfies z.ZodType<ReorderProjectsRequestBody>;

/** Validates a new experience, which is created with only its job title. */
export const createExperienceSchema = z.object({
  jobTitle: requiredLineSchema({
    emptyMessage: 'Enter a job title',
    maxLength: 100,
  }),
}) satisfies z.ZodType<CreateExperienceRequestBody>;

/**
 * Validates a change to one experience; at least one field must be sent. An
 * omitted field stays as it is and an empty one is cleared. The service checks
 * the dates against each other.
 */
export const updateExperienceSchema = createExperienceSchema
  .partial()
  .extend({
    company: clearableLineSchema(100).optional(),
    location: clearableLineSchema(100).optional(),
    startDate: clearableMonthSchema.optional(),
    endDate: clearableMonthSchema.optional(),
    bullets: bulletListSchema.optional(),
    tools: toolListSchema.optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateExperienceRequestBody>;

/** Validates a new experience order; the service checks the ids themselves. */
export const reorderExperiencesSchema =
  idOrderSchema satisfies z.ZodType<ReorderExperiencesRequestBody>;

/** Validates a new education, which is created with only its school. */
export const createEducationSchema = z.object({
  school: requiredLineSchema({
    emptyMessage: 'Enter a school',
    maxLength: 100,
  }),
}) satisfies z.ZodType<CreateEducationRequestBody>;

/**
 * Validates a change to one education; at least one field must be sent. An
 * omitted field stays as it is and an empty one is cleared. The service checks
 * the dates against each other.
 */
export const updateEducationSchema = createEducationSchema
  .partial()
  .extend({
    degree: clearableLineSchema(100).optional(),
    fieldOfStudy: clearableLineSchema(100).optional(),
    location: clearableLineSchema(100).optional(),
    gpa: clearableLineSchema(30).optional(),
    startDate: clearableMonthSchema.optional(),
    endDate: clearableMonthSchema.optional(),
    coursework: courseListSchema.optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateEducationRequestBody>;

/** Validates a new education order; the service checks the ids themselves. */
export const reorderEducationsSchema =
  idOrderSchema satisfies z.ZodType<ReorderEducationsRequestBody>;

/** Validates a new certification, which is created with only its name. */
export const createCertificationSchema = z.object({
  name: requiredLineSchema({ emptyMessage: 'Enter a name', maxLength: 100 }),
}) satisfies z.ZodType<CreateCertificationRequestBody>;

/**
 * Validates a change to one certification; at least one field must be sent. An
 * omitted field stays as it is and an empty one is cleared. The service checks
 * the dates against each other.
 */
export const updateCertificationSchema = createCertificationSchema
  .partial()
  .extend({
    issuer: clearableLineSchema(100).optional(),
    url: clearableLinkSchema.optional(),
    issueDate: clearableMonthSchema.optional(),
    expirationDate: clearableMonthSchema.optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateCertificationRequestBody>;

/** Validates a new certification order; the service checks the ids themselves. */
export const reorderCertificationsSchema =
  idOrderSchema satisfies z.ZodType<ReorderCertificationsRequestBody>;

/** Validates a new spoken language; an empty level is stored as `null`. */
export const createLanguageSchema = z.object({
  language: requiredLineSchema({
    emptyMessage: 'Enter a language',
    maxLength: 50,
  }),
  level: clearableLineSchema(50).optional(),
}) satisfies z.ZodType<CreateLanguageRequestBody>;

/** Validates a change to one language; at least one field must be sent. */
export const updateLanguageSchema = createLanguageSchema
  .partial()
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateLanguageRequestBody>;

/** Validates a new language order; the service checks the ids themselves. */
export const reorderLanguagesSchema =
  idOrderSchema satisfies z.ZodType<ReorderLanguagesRequestBody>;

/** Validates a new skill group order; the service checks the ids themselves. */
export const reorderSkillGroupsSchema =
  idOrderSchema satisfies z.ZodType<ReorderSkillGroupsRequestBody>;

/** Validates a new section order: every resume section, each exactly once. */
export const updateSectionOrderSchema = z.object({
  sectionOrder: z
    .array(z.enum(RESUME_SECTIONS))
    .length(RESUME_SECTIONS.length, 'Every section must be listed')
    .refine(
      (order) => new Set(order).size === order.length,
      'A section is listed twice',
    ),
}) satisfies z.ZodType<UpdateSectionOrderRequestBody>;

/** Validates a change to one skill group; at least one field must be sent. */
export const updateSkillGroupSchema = createSkillGroupSchema
  .partial()
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateSkillsRequestBody>;

/** Validates a change to the resume's own fields; an emptied field becomes `null`. */
export const patchResumeRequestBodySchema = z
  .object({
    name: renameResumeSchema.shape.name.optional(),
    headline: clearableTextSchema(200)
      .refine((value) => !LINE_BREAK.test(value ?? ''), 'Use a single line')
      .optional(),
    summary: clearableTextSchema(1000).optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<PatchResumeRequestBody>;
