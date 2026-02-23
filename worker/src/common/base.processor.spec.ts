import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { Media, MediaStatus } from '@prisma/client';
import { PrismaService } from '@mediadigest/shared';
import { BaseProcessor, RETRY_OPTIONS } from './base.processor';

// Concrete test subclass to test abstract BaseProcessor
class TestProcessor extends BaseProcessor {
  protected readonly logger = new Logger(TestProcessor.name);

  async process(): Promise<void> {
    // no-op for testing base class helpers
  }

  // Expose protected methods for testing
  public exposedFindMediaOrFail(mediaId: string) {
    return this.findMediaOrFail(mediaId);
  }

  public exposedRequireStoragePath(media: Media) {
    return this.requireStoragePath(media);
  }

  public exposedFindMediaWithTranscriptionOrFail(mediaId: string) {
    return this.findMediaWithTranscriptionOrFail(mediaId);
  }

  public exposedUpdateStatus(mediaId: string, status: MediaStatus) {
    return this.updateStatus(mediaId, status);
  }

  public exposedPersistTranscription(
    mediaId: string,
    result: Parameters<BaseProcessor['persistTranscription']>[1],
  ) {
    return this.persistTranscription(mediaId, result);
  }

  public exposedPersistSummary(
    mediaId: string,
    result: Parameters<BaseProcessor['persistSummary']>[1],
  ) {
    return this.persistSummary(mediaId, result);
  }
}

describe('BaseProcessor', () => {
  let processor: TestProcessor;
  let prisma: {
    media: Record<string, jest.Mock>;
    transcription: Record<string, jest.Mock>;
    summary: Record<string, jest.Mock>;
  };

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

  beforeEach(() => {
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

    processor = new TestProcessor(prisma as unknown as PrismaService);

    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  describe('RETRY_OPTIONS', () => {
    it('should have 3 attempts with exponential backoff', () => {
      expect(RETRY_OPTIONS).toEqual({
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
      });
    });
  });

  describe('findMediaOrFail', () => {
    it('should return media when found', async () => {
      prisma.media.findUnique.mockResolvedValue(pendingMedia);

      const result = await processor.exposedFindMediaOrFail(mediaId);

      expect(result).toEqual(pendingMedia);
      expect(prisma.media.findUnique).toHaveBeenCalledWith({
        where: { id: mediaId },
      });
    });

    it('should throw when media not found', async () => {
      prisma.media.findUnique.mockResolvedValue(null);

      await expect(processor.exposedFindMediaOrFail(mediaId)).rejects.toThrow(
        `Media ${mediaId} not found`,
      );
    });
  });

  describe('requireStoragePath', () => {
    it('should not throw when storage path exists', () => {
      expect(() =>
        processor.exposedRequireStoragePath(pendingMedia as Media),
      ).not.toThrow();
    });

    it('should throw when storage path is null', () => {
      expect(() =>
        processor.exposedRequireStoragePath({
          ...pendingMedia,
          storagePath: null,
        } as Media),
      ).toThrow(`Media ${mediaId} has no storage path`);
    });
  });

  describe('findMediaWithTranscriptionOrFail', () => {
    it('should return media with transcription when found', async () => {
      const mediaWithTrans = {
        ...pendingMedia,
        transcription: { id: 'trans-1', text: 'Hello' },
      };
      prisma.media.findUnique.mockResolvedValue(mediaWithTrans);

      const result =
        await processor.exposedFindMediaWithTranscriptionOrFail(mediaId);

      expect(result).toEqual(mediaWithTrans);
      expect(prisma.media.findUnique).toHaveBeenCalledWith({
        where: { id: mediaId },
        include: { transcription: true },
      });
    });

    it('should throw when media not found', async () => {
      prisma.media.findUnique.mockResolvedValue(null);

      await expect(
        processor.exposedFindMediaWithTranscriptionOrFail(mediaId),
      ).rejects.toThrow(`Media ${mediaId} not found`);
    });

    it('should throw when media has no transcription', async () => {
      prisma.media.findUnique.mockResolvedValue({
        ...pendingMedia,
        transcription: null,
      });

      await expect(
        processor.exposedFindMediaWithTranscriptionOrFail(mediaId),
      ).rejects.toThrow(`Media ${mediaId} has no transcription`);
    });
  });

  describe('updateStatus', () => {
    it('should update media status', async () => {
      await processor.exposedUpdateStatus(mediaId, 'TRANSCRIBING');

      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'TRANSCRIBING' },
      });
    });
  });

  describe('persistTranscription', () => {
    it('should upsert transcription data', async () => {
      const result = {
        text: 'Hello world',
        provider: 'openAi',
        language: 'en',
        duration: 10.5,
        segments: [{ start: 0, end: 10.5, text: 'Hello world' }],
      };

      await processor.exposedPersistTranscription(mediaId, result);

      const expectedData = {
        mediaId,
        text: result.text,
        provider: result.provider,
        language: result.language,
        duration: result.duration,
        segments: result.segments,
      };
      expect(prisma.transcription.upsert).toHaveBeenCalledWith({
        where: { mediaId },
        create: expectedData,
        update: expectedData,
      });
    });

    it('should handle missing optional fields', async () => {
      const result = { text: 'Hello', provider: 'openAi' };

      await processor.exposedPersistTranscription(mediaId, result);

      const expectedData = {
        mediaId,
        text: 'Hello',
        provider: 'openAi',
        language: undefined,
        duration: undefined,
        segments: undefined,
      };
      expect(prisma.transcription.upsert).toHaveBeenCalledWith({
        where: { mediaId },
        create: expectedData,
        update: expectedData,
      });
    });
  });

  describe('persistSummary', () => {
    it('should upsert summary data', async () => {
      const result = {
        text: 'Summary text',
        provider: 'claude',
        keyPoints: ['point 1'],
        actionItems: ['action 1'],
        promptVersion: '1.0.0',
      };

      await processor.exposedPersistSummary(mediaId, result);

      const expectedData = {
        mediaId,
        text: result.text,
        type: 'lecture',
        actionItems: result.actionItems,
        keyPoints: result.keyPoints,
        provider: result.provider,
        promptVersion: result.promptVersion,
      };
      expect(prisma.summary.upsert).toHaveBeenCalledWith({
        where: { mediaId },
        create: expectedData,
        update: expectedData,
      });
    });

    it('should default keyPoints and actionItems to empty arrays', async () => {
      const result = { text: 'Summary', provider: 'claude' };

      await processor.exposedPersistSummary(mediaId, result);

      expect(prisma.summary.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            keyPoints: [],
            actionItems: [],
          }),
        }),
      );
    });
  });

  describe('onCompleted', () => {
    it('should log completion', () => {
      const job = { id: 'job-1', name: 'transcribe' } as unknown as Job;

      processor.onCompleted(job);

      expect(Logger.prototype.log).toHaveBeenCalledWith(
        'Job job-1 (transcribe) completed',
      );
    });
  });

  describe('onFailed', () => {
    function createMockJob(overrides: Partial<Job> = {}): Job {
      return {
        id: 'job-1',
        name: 'transcribe',
        data: { mediaId },
        attemptsMade: 1,
        opts: { attempts: 3 },
        ...overrides,
      } as unknown as Job;
    }

    it('should mark media as FAILED when all retries exhausted', () => {
      const job = createMockJob({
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
      const job = createMockJob({
        attemptsMade: 1,
        opts: { attempts: 3 },
      } as Partial<Job>);
      const error = new Error('Temporary failure');

      processor.onFailed(job, error);

      expect(prisma.media.update).not.toHaveBeenCalled();
    });
  });
});
