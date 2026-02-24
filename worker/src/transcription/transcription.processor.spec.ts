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
import { AudioChunkerService } from './chunking/audio-chunker.service';

jest.mock('fs/promises', () => ({
  readFile: jest.fn(),
}));

import * as fs from 'fs/promises';

describe('TranscriptionProcessor', () => {
  let processor: TranscriptionProcessor;
  let prisma: {
    media: Record<string, jest.Mock>;
    transcription: Record<string, jest.Mock>;
  };
  let storage: { download: jest.Mock; getFilePath: jest.Mock };
  let transcription: {
    transcribe: jest.Mock;
    maxFileSize: jest.Mock;
  };
  let summarizationQueue: { add: jest.Mock };
  let chunker: { split: jest.Mock; cleanup: jest.Mock };

  const mediaId = 'test-media-id';

  const smallMedia = {
    id: mediaId,
    filename: 'abc123-test.mp3',
    originalName: 'test.mp3',
    mimeType: 'audio/mpeg',
    size: 1024,
    status: 'PENDING',
    storagePath: 'uploads/abc123-test.mp3',
  };

  const largeMedia = {
    ...smallMedia,
    size: 30 * 1024 * 1024, // 30 MB — exceeds 25 MB limit
  };

  const transcriptionResult = {
    text: 'Hello world',
    provider: 'openAi',
    language: 'en',
    duration: 10.5,
    segments: [{ start: 0, end: 10.5, text: 'Hello world' }],
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prisma = {
      media: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      transcription: {
        upsert: jest.fn().mockResolvedValue({}),
      },
    };

    storage = {
      download: jest.fn(),
      getFilePath: jest.fn(),
    };
    transcription = {
      transcribe: jest.fn(),
      maxFileSize: jest.fn().mockReturnValue(25 * 1024 * 1024),
    };
    summarizationQueue = { add: jest.fn() };
    chunker = {
      split: jest.fn(),
      cleanup: jest.fn().mockResolvedValue(undefined),
    };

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
        { provide: AudioChunkerService, useValue: chunker },
      ],
    }).compile();

    processor = module.get(TranscriptionProcessor);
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

  describe('process — direct path (small files)', () => {
    it('should transcribe and enqueue summarize job', async () => {
      prisma.media.findUnique.mockResolvedValue(smallMedia);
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
      expect(storage.download).toHaveBeenCalledWith(smallMedia.storagePath);
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'TRANSCRIBING' },
      });
      expect(transcription.transcribe).toHaveBeenCalledWith(
        Buffer.from('audio data'),
        smallMedia.mimeType,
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

    it('should not invoke chunker for small files', async () => {
      prisma.media.findUnique.mockResolvedValue(smallMedia);
      storage.download.mockResolvedValue(Buffer.from('audio data'));
      transcription.transcribe.mockResolvedValue(transcriptionResult);

      await processor.process(createMockJob({ mediaId }));

      expect(chunker.split).not.toHaveBeenCalled();
      expect(storage.getFilePath).not.toHaveBeenCalled();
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
        ...smallMedia,
        storagePath: null,
      });

      const job = createMockJob({ mediaId });
      await expect(processor.process(job)).rejects.toThrow(
        `Media ${mediaId} has no storage path`,
      );
    });
  });

  describe('process — chunked path (large files)', () => {
    const chunkResults = [
      {
        text: 'First part',
        provider: 'openAi',
        language: 'en',
        duration: 60,
        segments: [{ start: 0, end: 60, text: 'First part' }],
      },
      {
        text: 'Second part',
        provider: 'openAi',
        language: 'en',
        duration: 40,
        segments: [{ start: 0, end: 40, text: 'Second part' }],
      },
    ];

    const fakeChunks = [
      { path: '/tmp/chunk-0.ogg', startTime: 0, duration: 60 },
      { path: '/tmp/chunk-1.ogg', startTime: 60, duration: 40 },
    ];

    it('should split, transcribe chunks, and merge results', async () => {
      prisma.media.findUnique.mockResolvedValue(largeMedia);
      storage.getFilePath.mockReturnValue('/uploads/abc123-test.mp3');
      chunker.split.mockResolvedValue(fakeChunks);
      (fs.readFile as jest.Mock)
        .mockResolvedValueOnce(Buffer.from('chunk-0'))
        .mockResolvedValueOnce(Buffer.from('chunk-1'));
      transcription.transcribe
        .mockResolvedValueOnce(chunkResults[0])
        .mockResolvedValueOnce(chunkResults[1]);

      const result = await processor.process(createMockJob({ mediaId }));

      expect(storage.getFilePath).toHaveBeenCalledWith(largeMedia.storagePath);
      expect(chunker.split).toHaveBeenCalledWith(
        '/uploads/abc123-test.mp3',
        25 * 1024 * 1024,
        largeMedia.mimeType,
      );
      expect(transcription.transcribe).toHaveBeenCalledTimes(2);
      expect(transcription.transcribe).toHaveBeenCalledWith(
        Buffer.from('chunk-0'),
        'audio/ogg',
      );
      expect(transcription.transcribe).toHaveBeenCalledWith(
        Buffer.from('chunk-1'),
        'audio/ogg',
      );

      // Merged result
      expect(result.mediaId).toBe(mediaId);
      expect(result.provider).toBe('openAi');
      expect(result.language).toBe('en');
      expect(result.duration).toBe(100);
      expect(result.segments).toBe(2);

      expect(chunker.cleanup).toHaveBeenCalledWith(fakeChunks);
      expect(summarizationQueue.add).toHaveBeenCalled();
    });

    it('should not download the full file for large files', async () => {
      prisma.media.findUnique.mockResolvedValue(largeMedia);
      storage.getFilePath.mockReturnValue('/uploads/abc123-test.mp3');
      chunker.split.mockResolvedValue([fakeChunks[0]]);
      (fs.readFile as jest.Mock).mockResolvedValue(Buffer.from('chunk'));
      transcription.transcribe.mockResolvedValue(chunkResults[0]);

      await processor.process(createMockJob({ mediaId }));

      expect(storage.download).not.toHaveBeenCalled();
    });

    it('should cleanup chunks even if transcription fails', async () => {
      prisma.media.findUnique.mockResolvedValue(largeMedia);
      storage.getFilePath.mockReturnValue('/uploads/abc123-test.mp3');
      chunker.split.mockResolvedValue(fakeChunks);
      (fs.readFile as jest.Mock).mockResolvedValue(Buffer.from('chunk'));
      transcription.transcribe.mockRejectedValue(new Error('API error'));

      await expect(
        processor.process(createMockJob({ mediaId })),
      ).rejects.toThrow('API error');

      expect(chunker.cleanup).toHaveBeenCalledWith(fakeChunks);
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
