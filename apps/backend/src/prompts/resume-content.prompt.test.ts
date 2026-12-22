import { describe, expect, it } from 'vitest';

import { makeRepo } from '../test-utils/analyzed-repository';
import { buildResumeContentPrompt } from './resume-content.prompt';

const repository = makeRepo({
  id: 1,
  testingCounts: {
    repoTotals: { testFileCount: 4, sourceFileCount: 10, ratio: 0.4 },
    byArea: [
      {
        areaName: 'Express',
        path: 'apps/backend',
        testFileCount: 3,
        sourceFileCount: 6,
        ratio: 0.5,
      },
    ],
  },
});

describe('buildResumeContentPrompt', () => {
  it('leaves test ratios out of the prompt', () => {
    const prompt = buildResumeContentPrompt({ repositories: [repository] });

    expect(prompt).not.toContain('ratio');
    expect(prompt).toContain('"testFileCount":4');
  });

  it('adds cut="true" only to the file that was cut', () => {
    // Arrange
    const repositoryWithFiles = makeRepo({
      id: 1,
      files: [
        { path: 'src/order.service.ts', content: 'order', isCut: true },
        { path: 'src/user.service.ts', content: 'user', isCut: false },
      ],
    });

    // Act
    const prompt = buildResumeContentPrompt({
      repositories: [repositoryWithFiles],
    });

    // Assert
    expect(prompt).toContain('<file path="src/order.service.ts" cut="true">');
    expect(prompt).toContain('<file path="src/user.service.ts">');
  });

  it('leaves out the path of a file whose content is null', () => {
    // Arrange
    const repositoryWithUnreadFile = makeRepo({
      id: 1,
      files: [{ path: 'src/payment.service.ts', content: null }],
    });

    // Act
    const prompt = buildResumeContentPrompt({
      repositories: [repositoryWithUnreadFile],
    });

    // Assert
    expect(prompt).not.toContain('src/payment.service.ts');
  });

  it('adds no <job_description> block when jobDescription is null', () => {
    // Arrange
    const jobDescription = null;

    // Act
    const prompt = buildResumeContentPrompt({
      repositories: [repository],
      jobDescription,
    });

    // Assert
    expect(prompt).not.toContain('<job_description>');
  });
});
