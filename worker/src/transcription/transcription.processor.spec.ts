import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
  PrismaService,
  StorageService,
  SUMMARIZATION_QUEUE,
  SUMMARIZE_JOB,
} from '@mediadigest/shared';
import { TRANSCRIPTION_PROVIDER } from './providers/transcription-provider.interface';
import { TranscriptionProcessor } from './transcription.processor';

describe('TranscriptionProcessor', () => {
  let processor: TranscriptionProcessor;
  let prisma: {
    media: Record<string, jest.Mock>;
    transcription: Record<string, jest.Mock>;
  };
  let storage: { download: jest.Mock };
  let transcription: { transcribe: jest.Mock };
  let summarizationQueue: { add: jest.Mock };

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

  beforeEach(async () => {
    prisma = {
      media: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      transcription: {
        upsert: jest.fn().mockResolvedValue({}),
      },
    };

    storage = { download: jest.fn() };
    transcription = { transcribe: jest.fn() };
    summarizationQueue = { add: jest.fn() };

    const module = await Test.createTestingModule({
      providers: [
        TranscriptionProcessor,
        { provide: PrismaService, useValue: prisma },
        { provide: StorageService, useValue: storage },
        { provide: TRANSCRIPTION_PROVIDER, useValue: transcription },
        {
          provide: getQueueToken(SUMMARIZATION_QUEUE),
          useValue: summarizationQueue,
        },
      ],
    }).compile();

    processor = module.get(TranscriptionProcessor);

    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  function createMockJob<T>(data: T, overrides: Partial<Job> = {}): Job<T> {
    return {
      id: 'job-1',
      name: 'transcribe',
      data,
      attemptsMade: 1,
      opts: { attempts: 3 },
      ...overrides,
    } as unknown as Job<T>;
  }

  describe('process', () => {
    it('should transcribe and enqueue summarize job', async () => {
      prisma.media.findUnique.mockResolvedValue(pendingMedia);
      storage.download.mockResolvedValue(Buffer.from('audio data'));
      transcription.transcribe.mockResolvedValue(transcriptionResult);

      const job = createMockJob({ mediaId });
      const result = await processor.process(job);

      expect(result).toEqual({
        mediaId,
        language: 'en',
        duration: 10.5,
        segments: 1,
        provider: 'openAi',
      });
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
      expect(summarizationQueue.add).toHaveBeenCalledWith(
        SUMMARIZE_JOB,
        { mediaId },
        { attempts: 3, backoff: { type: 'exponential', delay: 1000 } },
      );
    });

    it('should throw when media not found', async () => {
      prisma.media.findUnique.mockResolvedValue(null);

      const job = createMockJob({ mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} not found`,
      );
    });

    it('should throw when media has no storage path', async () => {
      prisma.media.findUnique.mockResolvedValue({
        ...pendingMedia,
        storagePath: null,
      });

      const job = createMockJob({ mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} has no storage path`,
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
  });
});
