import { Test } from '@nestjs/testing';
import { Logger } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import { ProcessingProcessor } from './processing.processor';
import {
  PrismaService,
  StorageService,
  PROCESSING_QUEUE,
  TRANSCRIBE_JOB,
  SUMMARIZE_JOB,
} from '@mediadigest/shared';
import { TranscriptionService } from './transcription/transcription.service';
import { SummarizationService } from './summarization/summarization.service';
import { Job } from 'bullmq';

describe('ProcessingProcessor', () => {
  let processor: ProcessingProcessor;
  let prisma: {
    media: Record<string, jest.Mock>;
    transcription: Record<string, jest.Mock>;
    summary: Record<string, jest.Mock>;
  };
  let storage: { download: jest.Mock };
  let transcription: { transcribe: jest.Mock };
  let summarization: { summarize: jest.Mock };
  let queue: { add: jest.Mock };

  const mediaId = 'test-media-id';

  const pendingMedia = {
    id: mediaId,
    filename: 'abc123-test.mp3',
    originalName: 'test.mp3',
    mimeType: 'audio/mpeg',
    size: 1024,
    status: 'PENDING',
    storagePath: 'uploads/abc123-test.mp3',
  };

  const transcriptionResult = {
    text: 'Hello world',
    provider: 'openAi',
    language: 'en',
    duration: 10.5,
    segments: [{ start: 0, end: 10.5, text: 'Hello world' }],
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
      transcription: {
        upsert: jest.fn().mockResolvedValue({}),
      },
      summary: {
        upsert: jest.fn().mockResolvedValue({}),
      },
    };

    storage = { download: jest.fn() };
    transcription = { transcribe: jest.fn() };
    summarization = { summarize: jest.fn() };
    queue = { add: jest.fn() };

    const module = await Test.createTestingModule({
      providers: [
        ProcessingProcessor,
        { provide: PrismaService, useValue: prisma },
        { provide: StorageService, useValue: storage },
        { provide: TranscriptionService, useValue: transcription },
        { provide: SummarizationService, useValue: summarization },
        { provide: getQueueToken(PROCESSING_QUEUE), useValue: queue },
      ],
    }).compile();

    processor = module.get(ProcessingProcessor);

    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  function createMockJob<T>(
    name: string,
    data: T,
    overrides: Partial<Job> = {},
  ): Job<T> {
    return {
      id: 'job-1',
      name,
      data,
      attemptsMade: 1,
      opts: { attempts: 3 },
      ...overrides,
    } as unknown as Job<T>;
  }

  describe('handleTranscribe', () => {
    it('should process transcription and enqueue summarize job', async () => {
      prisma.media.findUnique.mockResolvedValue(pendingMedia);
      storage.download.mockResolvedValue(Buffer.from('audio data'));
      transcription.transcribe.mockResolvedValue(transcriptionResult);

      const job = createMockJob(TRANSCRIBE_JOB, { mediaId });
      await processor.process(job);

      expect(prisma.media.findUnique).toHaveBeenCalledWith({
        where: { id: mediaId },
      });
      expect(storage.download).toHaveBeenCalledWith(pendingMedia.storagePath);
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'TRANSCRIBING' },
      });
      expect(transcription.transcribe).toHaveBeenCalledWith(
        Buffer.from('audio data'),
        pendingMedia.mimeType,
      );

      const expectedData = {
        mediaId,
        text: transcriptionResult.text,
        provider: transcriptionResult.provider,
        language: transcriptionResult.language,
        duration: transcriptionResult.duration,
        segments: transcriptionResult.segments,
      };
      expect(prisma.transcription.upsert).toHaveBeenCalledWith({
        where: { mediaId },
        create: expectedData,
        update: expectedData,
      });
      expect(queue.add).toHaveBeenCalledWith(
        SUMMARIZE_JOB,
        { mediaId },
        { attempts: 3, backoff: { type: 'exponential', delay: 1000 } },
      );
    });

    it('should throw when media not found', async () => {
      prisma.media.findUnique.mockResolvedValue(null);

      const job = createMockJob(TRANSCRIBE_JOB, { mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} not found`,
      );
    });

    it('should throw when media has no storage path', async () => {
      prisma.media.findUnique.mockResolvedValue({
        ...pendingMedia,
        storagePath: null,
      });

      const job = createMockJob(TRANSCRIBE_JOB, { mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} has no storage path`,
      );
    });
  });

  describe('handleSummarize', () => {
    const mediaWithTranscription = {
      ...pendingMedia,
      status: 'TRANSCRIBING',
      transcription: {
        id: 'trans-1',
        mediaId,
        text: 'Hello world',
      },
    };

    it('should process summarization and mark as COMPLETED', async () => {
      prisma.media.findUnique.mockResolvedValue(mediaWithTranscription);
      summarization.summarize.mockResolvedValue(summarizationResult);

      const job = createMockJob(SUMMARIZE_JOB, { mediaId });
      await processor.process(job);

      expect(prisma.media.findUnique).toHaveBeenCalledWith({
        where: { id: mediaId },
        include: { transcription: true },
      });
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'SUMMARIZING' },
      });
      expect(summarization.summarize).toHaveBeenCalledWith(
        'Hello world',
        { extractActionItems: true, extractKeyPoints: true },
      );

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

      const job = createMockJob(SUMMARIZE_JOB, { mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} not found`,
      );
    });

    it('should throw when media has no transcription', async () => {
      prisma.media.findUnique.mockResolvedValue({
        ...pendingMedia,
        transcription: null,
      });

      const job = createMockJob(SUMMARIZE_JOB, { mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} has no transcription`,
      );
    });
  });

  describe('onFailed', () => {
    it('should mark media as FAILED when all retries exhausted', () => {
      const job = createMockJob(TRANSCRIBE_JOB, { mediaId }, {
        attemptsMade: 3,
        opts: { attempts: 3 },
      } as Partial<Job>);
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
      const job = createMockJob(TRANSCRIBE_JOB, { mediaId }, {
        attemptsMade: 1,
        opts: { attempts: 3 },
      } as Partial<Job>);
      const error = new Error('Temporary failure');

      processor.onFailed(job, error);

      expect(prisma.media.update).not.toHaveBeenCalled();
    });
  });
});
