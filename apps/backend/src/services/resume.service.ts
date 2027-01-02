import { RETRYABLE_FAILURE_REASONS } from 'shared';
import { Prisma } from '../../prisma/generated/client/client.js';
import { prisma } from '../lib';

import {
  CreateResumeInput,
  CreateResumeOutput,
  DeleteResumeInput,
  DuplicateResumeInput,
  GetResumeByIdForWorkerInput,
  GetResumeForUserInput,
  ListResumesForUserInput,
  MarkResumeFailedInput,
  ResetFailedResumeInput,
  SaveResumeContentInput,
  UpdateResumeInput,
  UpdateResumeRepositoriesStatusInput,
} from '../types/resume';

const CARD_FIELDS = {
  id: true,
  name: true,
  headline: true,
  status: true,
  updatedAt: true,
} as const;

// A section row's key belongs to the request that made it, so it is never shown or copied.
const SECTION_KEY = { idempotencyKey: true } as const;

async function findResumeIdByKey(
  input: Pick<CreateResumeInput, 'userId' | 'idempotencyKey'>,
) {
  return prisma.resume.findUnique({
    where: {
      userId_idempotencyKey: {
        userId: input.userId,
        idempotencyKey: input.idempotencyKey,
      },
    },
    select: { id: true },
  });
}

/** Creates a row once per idempotency key; a repeat gets the existing one. */
async function createOnce<T>({
  find,
  create,
}: {
  find: () => Promise<T | null>;
  create: () => Promise<T>;
}): Promise<T> {
  const existing = await find();
  if (existing) return existing;

  try {
    return await create();
  } catch (e) {
    const isDuplicateKey =
      e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
    if (!isDuplicateKey) throw e;

    // A request with the same key committed between our lookup and insert.
    const winner = await find();
    if (!winner) throw e;
    return winner;
  }
}

/**
 * Creates a resume with a `PENDING` row per selected repository and a copy of
 * the user's profile rows, if any, in one nested write; other sections start
 * empty. A repeated idempotency key returns the resume it first created,
 * including after a concurrent insert.
 */
export async function createResume(
  input: CreateResumeInput,
): Promise<CreateResumeOutput> {
  return createOnce({
    find: () => findResumeIdByKey(input),
    create: async () => {
      const userProfile = await prisma.profile.findUnique({
        where: { userId: input.userId },
        select: {
          contact: true,
          experiences: {
            orderBy: [
              { endDate: { sort: 'desc', nulls: 'first' } },
              { startDate: 'desc' },
            ],
          },
          educations: {
            orderBy: [
              { endDate: { sort: 'desc', nulls: 'first' } },
              { startDate: 'desc' },
            ],
          },
          certifications: {
            orderBy: { issueDate: { sort: 'desc', nulls: 'last' } },
          },
          languages: {
            orderBy: { position: 'asc' },
          },
        },
      });

      const { contact, experiences, educations, certifications, languages } =
        userProfile ?? {};

      const resume = await prisma.resume.create({
        data: {
          userId: input.userId,
          repositories: {
            createMany: {
              data: input.repos.map((repo) => ({
                githubRepoId: String(repo.id),
                repoFullName: repo.fullName,
              })),
              skipDuplicates: true,
            },
          },
          sectionOrder: [
            'contact',
            'headline',
            'summary',
            'skills',
            'projects',
            'experience',
            'education',
            'certifications',
            'languages',
          ],
          contact: contact
            ? {
                create: {
                  name: contact.name,
                  email: contact.email,
                  phone: contact.phone,
                  location: contact.location,
                  linkedinUrl: contact.linkedinUrl,
                  githubUrl: contact.githubUrl,
                  websiteUrl: contact.websiteUrl,
                },
              }
            : undefined,
          experiences: experiences?.length
            ? {
                createMany: {
                  data: experiences.map((exp, idx) => ({
                    jobTitle: exp.jobTitle,
                    company: exp.company,
                    startDate: exp.startDate,
                    endDate: exp.endDate,
                    position: idx,
                    bullets: exp.bullets,
                    location: exp.location,
                    tools: exp.tools,
                  })),
                },
              }
            : undefined,
          educations: educations?.length
            ? {
                createMany: {
                  data: educations.map((edu, idx) => ({
                    degree: edu.degree,
                    fieldOfStudy: edu.fieldOfStudy,
                    school: edu.school,
                    location: edu.location,
                    startDate: edu.startDate,
                    endDate: edu.endDate,
                    gpa: edu.gpa,
                    coursework: edu.coursework,
                    position: idx,
                  })),
                },
              }
            : undefined,
          certifications: certifications?.length
            ? {
                createMany: {
                  data: certifications.map((cert, idx) => ({
                    name: cert.name,
                    issuer: cert.issuer,
                    url: cert.url,
                    issueDate: cert.issueDate,
                    expirationDate: cert.expirationDate,
                    position: idx,
                  })),
                },
              }
            : undefined,
          languages: languages?.length
            ? {
                createMany: {
                  data: languages.map((lang, idx) => ({
                    language: lang.language,
                    level: lang.level,
                    position: idx,
                  })),
                },
              }
            : undefined,
          idempotencyKey: input.idempotencyKey,
        },
      });

      return { id: resume.id };
    },
  });
}

/**
 * Marks the resume `FAILED` with the reason if it is still `GENERATING`. Returns
 * whether a resume was changed.
 */
export async function markResumeFailed({
  resumeId,
  failureReason,
}: MarkResumeFailedInput) {
  const { count } = await prisma.resume.updateMany({
    where: { id: resumeId, status: 'GENERATING' },
    data: {
      status: 'FAILED',
      failureReason,
    },
  });

  return count === 1;
}

/** Returns only the fields the generation job needs, or `null` if the resume is gone. */
export async function getResumeByIdForWorker({
  resumeId,
}: GetResumeByIdForWorkerInput) {
  return prisma.resume.findUnique({
    where: { id: resumeId },
    select: {
      id: true,
      status: true,
      userId: true,
      jobDescription: true,
      repositories: { select: { githubRepoId: true, status: true } },
    },
  });
}

/**
 * Returns the resume with its contact, every section list in order and its
 * repositories by name, or `null` when it does not exist or belongs to another
 * user.
 */
export async function getResumeForUser({
  resumeId,
  userId,
}: GetResumeForUserInput) {
  return prisma.resume.findFirst({
    where: { id: resumeId, userId },
    omit: { idempotencyKey: true, userId: true },
    include: {
      contact: true,
      skillGroups: { orderBy: { position: 'asc' }, omit: SECTION_KEY },
      projects: { orderBy: { position: 'asc' }, omit: SECTION_KEY },
      experiences: { orderBy: { position: 'asc' }, omit: SECTION_KEY },
      educations: { orderBy: { position: 'asc' }, omit: SECTION_KEY },
      certifications: { orderBy: { position: 'asc' }, omit: SECTION_KEY },
      languages: { orderBy: { position: 'asc' }, omit: SECTION_KEY },
      repositories: { orderBy: { repoFullName: 'asc' } },
    },
  });
}

/** Returns the user's resumes, newest first, with only the fields a list needs. */
export async function listResumesForUser({ userId }: ListResumesForUserInput) {
  return prisma.resume.findMany({
    where: { userId },
    select: CARD_FIELDS,
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Returns only the id of the user's resume, or `null` when it does not exist or
 * belongs to another user.
 */
export async function getResumeIdForUser({
  resumeId,
  userId,
}: GetResumeForUserInput) {
  return prisma.resume.findFirst({
    where: { id: resumeId, userId },
    select: { id: true },
  });
}

/**
 * Returns only the status of the user's resume, or `null` when it does not exist
 * or belongs to another user.
 */
export async function getResumeStatusForUser({
  resumeId,
  userId,
}: GetResumeForUserInput) {
  return prisma.resume.findFirst({
    where: { id: resumeId, userId },
    select: { status: true },
  });
}

/**
 * Updates the user's resume and returns it in a list with only the card fields.
 * The list is empty when it does not exist or belongs to another user, or when
 * `headline` or `summary` is sent for a resume that is not `READY`.
 */
export async function updateResume({
  resumeId,
  userId,
  name,
  headline,
  summary,
}: UpdateResumeInput) {
  // Generation writes these two, so only the name may change before `READY`.
  const editsContent = headline !== undefined || summary !== undefined;

  return prisma.resume.updateManyAndReturn({
    where: {
      id: resumeId,
      userId,
      status: editsContent ? 'READY' : undefined,
    },
    data: { name, headline, summary },
    select: CARD_FIELDS,
  });
}

/**
 * Deletes the user's resume, and its sections and repository rows with it.
 * Returns false when it does not exist or belongs to another user.
 */
export async function deleteResume({ resumeId, userId }: DeleteResumeInput) {
  const { count } = await prisma.resume.deleteMany({
    where: { id: resumeId, userId },
  });

  return count === 1;
}

/**
 * Copies the user's `READY` resume with its sections and repository rows, and
 * returns the copy's card fields, or `null` when there is no such resume. A
 * repeated idempotency key returns the copy it first created.
 */
export async function duplicateResume(input: DuplicateResumeInput) {
  const rowKeys = { id: true, resumeId: true } as const;
  const profileRowKeys = { ...rowKeys, profileId: true } as const;
  const sectionKeys = { ...rowKeys, ...SECTION_KEY };
  const profileSectionKeys = { ...profileRowKeys, ...SECTION_KEY };

  const findCopy = () =>
    prisma.resume.findUnique({
      where: {
        userId_idempotencyKey: {
          userId: input.userId,
          idempotencyKey: input.idempotencyKey,
        },
      },
      select: CARD_FIELDS,
    });

  // The key is checked first, so a retry works even if the original was deleted.
  return createOnce({
    find: findCopy,
    create: async () => {
      const resume = await prisma.resume.findFirst({
        where: {
          id: input.resumeId,
          userId: input.userId,
          status: 'READY',
        },
        include: {
          contact: {
            omit: { ...profileRowKeys, createdAt: true, updatedAt: true },
          },
          projects: { omit: sectionKeys },
          skillGroups: { omit: sectionKeys },
          repositories: { omit: rowKeys },
          experiences: { omit: profileSectionKeys },
          educations: { omit: profileSectionKeys },
          certifications: { omit: profileSectionKeys },
          languages: { omit: profileSectionKeys },
        },
      });
      if (!resume) return null;

      return prisma.resume.create({
        data: {
          userId: input.userId,
          idempotencyKey: input.idempotencyKey,
          status: resume.status,
          // Keeps the copy within the 100 characters a rename allows.
          name: `${resume.name.slice(0, 93)} (copy)`,
          headline: resume.headline,
          summary: resume.summary,
          jobDescription: resume.jobDescription,
          sectionOrder: resume.sectionOrder,
          contact: resume.contact ? { create: resume.contact } : undefined,
          projects: { createMany: { data: resume.projects } },
          skillGroups: { createMany: { data: resume.skillGroups } },
          repositories: { createMany: { data: resume.repositories } },
          experiences: { createMany: { data: resume.experiences } },
          educations: { createMany: { data: resume.educations } },
          certifications: { createMany: { data: resume.certifications } },
          languages: { createMany: { data: resume.languages } },
        },
        select: CARD_FIELDS,
      });
    },
  });
}

/**
 * Sets the status of the resume's repositories with the listed GitHub ids in one
 * query. Makes no query for an empty list and does not check the resume's own
 * status.
 */
export async function updateResumeRepositoriesStatus({
  resumeId,
  status,
  githubRepoIds,
}: UpdateResumeRepositoriesStatusInput) {
  if (githubRepoIds.length === 0) return;

  await prisma.resumeRepository.updateMany({
    where: {
      resumeId,
      githubRepoId: {
        in: githubRepoIds,
      },
    },
    data: {
      status,
    },
  });
}

/**
 * Moves the user's resume from `FAILED` back to `GENERATING` and clears its
 * failure reason, only when the reason is in `RETRYABLE_FAILURE_REASONS`. Returns
 * whether a resume was changed.
 */
export async function resetFailedResume({
  resumeId,
  userId,
}: ResetFailedResumeInput) {
  const { count } = await prisma.resume.updateMany({
    where: {
      id: resumeId,
      userId,
      status: 'FAILED',
      failureReason: { in: RETRYABLE_FAILURE_REASONS },
    },
    data: {
      status: 'GENERATING',
      failureReason: null,
    },
  });

  return count === 1;
}

/**
 * Saves the generated content on the resume, marks it `READY` and sets the user's
 * `onboardingCompletedAt` if it is still empty, all in one transaction. Returns
 * false and saves nothing when the resume is no longer `GENERATING`.
 */
export async function saveResumeContent({
  resumeId,
  userId,
  content,
}: SaveResumeContentInput) {
  const { headline, summary, skillGroups, projects } = content;

  return prisma.$transaction(async (tx) => {
    const { count } = await tx.resume.updateMany({
      where: { id: resumeId, status: 'GENERATING' },
      data: { headline, summary, status: 'READY' },
    });
    if (count === 0) return false;

    await tx.skillGroup.createMany({
      data: skillGroups.map(({ title, skills }, idx) => ({
        resumeId,
        title,
        skills,
        position: idx,
      })),
    });

    await tx.project.createMany({
      data: projects.map(
        ({ name, repoUrl, description, tools, bullets }, idx) => ({
          resumeId,
          name,
          description,
          tools,
          bullets: bullets.map((bullet) => bullet.text),
          repoUrl,
          position: idx,
        }),
      ),
    });

    await tx.user.updateMany({
      where: { clerkUserId: userId, onboardingCompletedAt: null },
      data: { onboardingCompletedAt: new Date() },
    });

    return true;
  });
}
