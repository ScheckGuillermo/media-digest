import { Media, MediaStatus } from '@prisma/client';

export const TEST_MEDIA_ID = 'test-media-id';

export function buildMediaFixture(overrides: Partial<Media> = {}): Media {
  return {
    id: TEST_MEDIA_ID,
    filename: 'abc123-test.mp3',
    originalName: 'test.mp3',
    mimeType: 'audio/mpeg',
    size: 1024,
    status: MediaStatus.PENDING,
    storagePath: 'uploads/abc123-test.mp3',
    transcriptionModel: null,
    summarizationModel: null,
    errorMessage: null,
    metadata: null,
    retryCount: 0,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    ...overrides,
  } as Media;
}

export function buildTranscriptionResult(
  overrides: Record<string, unknown> = {},
) {
  return {
    text: 'Hello world',
    provider: 'openAi',
    language: 'en',
    duration: 10.5,
    segments: [{ start: 0, end: 10.5, text: 'Hello world' }],
    ...overrides,
  };
}

export function buildSummarizationResult(
  overrides: Record<string, unknown> = {},
) {
  return {
    text: 'Summary of the transcription.',
    keyPoints: ['Key point 1'],
    actionItems: ['Action item 1'],
    provider: 'claude',
    promptVersion: '1.0.0',
    ...overrides,
  };
}
