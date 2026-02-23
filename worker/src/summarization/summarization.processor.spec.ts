import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Job } from 'bullmq';
import { PrismaService } from '@mediadigest/shared';
import { SUMMARIZATION_PROVIDER } from './providers/summarization-provider.interface';
import { SummarizationProcessor } from './summarization.processor';

describe('SummarizationProcessor', () => {
  let processor: SummarizationProcessor;
  let prisma: {
    media: Record<string, jest.Mock>;
    summary: Record<string, jest.Mock>;
  };
  let summarization: { summarize: jest.Mock };

  const mediaId = 'test-media-id';

  const mediaWithTranscription = {
    id: mediaId,
    filename: 'abc123-test.mp3',
    originalName: 'test.mp3',
    mimeType: 'audio/mpeg',
    size: 1024,
    status: 'TRANSCRIBING',
    storagePath: 'uploads/abc123-test.mp3',
    transcription: {
      id: 'trans-1',
      mediaId,
      text: 'Hello world',
    },
  };

  const summarizationResult = {
    text: 'Summary of the transcription.',
    keyPoints: ['Key point 1'],
    actionItems: ['Action item 1'],
    provider: 'claude',
    promptVersion: '1.0.0',
  };

  beforeEach(async () => {
    prisma = {
      media: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      summary: {
        upsert: jest.fn().mockResolvedValue({}),
      },
    };

    summarization = { summarize: jest.fn() };

    const module = await Test.createTestingModule({
      providers: [
        SummarizationProcessor,
        { provide: PrismaService, useValue: prisma },
        { provide: SUMMARIZATION_PROVIDER, useValue: summarization },
      ],
    }).compile();

    processor = module.get(SummarizationProcessor);

    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  function createMockJob<T>(data: T, overrides: Partial<Job> = {}): Job<T> {
    return {
      id: 'job-1',
      name: 'summarize',
      data,
      attemptsMade: 1,
      opts: { attempts: 3 },
      ...overrides,
    } as unknown as Job<T>;
  }

  describe('process', () => {
    it('should summarize and mark as COMPLETED', async () => {
      prisma.media.findUnique.mockResolvedValue(mediaWithTranscription);
      summarization.summarize.mockResolvedValue(summarizationResult);

      const job = createMockJob({ mediaId });
      const result = await processor.process(job);

      expect(result).toEqual({
        mediaId,
        keyPoints: 1,
        actionItems: 1,
        provider: 'claude',
        promptVersion: '1.0.0',
      });
      expect(prisma.media.findUnique).toHaveBeenCalledWith({
        where: { id: mediaId },
        include: { transcription: true },
      });
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'SUMMARIZING' },
      });
      expect(summarization.summarize).toHaveBeenCalledWith('Hello world', {
        extractActionItems: true,
        extractKeyPoints: true,
      });

      const expectedData = {
        mediaId,
        text: summarizationResult.text,
        type: 'lecture',
        actionItems: summarizationResult.actionItems,
        keyPoints: summarizationResult.keyPoints,
        provider: summarizationResult.provider,
        promptVersion: summarizationResult.promptVersion,
      };
      expect(prisma.summary.upsert).toHaveBeenCalledWith({
        where: { mediaId },
        create: expectedData,
        update: expectedData,
      });
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'COMPLETED' },
      });
    });

    it('should throw when media not found', async () => {
      prisma.media.findUnique.mockResolvedValue(null);

      const job = createMockJob({ mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} not found`,
      );
    });

    it('should throw when media has no transcription', async () => {
      prisma.media.findUnique.mockResolvedValue({
        ...mediaWithTranscription,
        transcription: null,
      });

      const job = createMockJob({ mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} has no transcription`,
      );
    });
  });

  describe('onFailed (inherited)', () => {
    it('should mark media as FAILED when all retries exhausted', () => {
      const job = createMockJob(
        { mediaId },
        { attemptsMade: 3, opts: { attempts: 3 } } as Partial<Job>,
      );
      const error = new Error('Service unavailable');

      processor.onFailed(job, error);

      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: {
          status: 'FAILED',
          errorMessage: 'Service unavailable',
        },
      });
    });

    it('should not mark media as FAILED on intermediate retry', () => {
      const job = createMockJob(
        { mediaId },
        { attemptsMade: 1, opts: { attempts: 3 } } as Partial<Job>,
      );
      const error = new Error('Temporary failure');

      processor.onFailed(job, error);

      expect(prisma.media.update).not.toHaveBeenCalled();
    });
  });
});
