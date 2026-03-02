import { Test } from '@nestjs/testing';
import {
  PrismaService,
  createMockPrismaService,
  MockPrismaService,
  createMockJob,
  buildMediaFixture,
  buildSummarizationResult,
  TEST_MEDIA_ID,
} from '@mediadigest/shared';
import { MediaStatus } from '@prisma/client';
import { SUMMARIZATION_PROVIDER } from './providers/summarization-provider.interface';
import { SummarizationProcessor } from './summarization.processor';

describe('SummarizationProcessor', () => {
  let processor: SummarizationProcessor;
  let prisma: MockPrismaService;
  let summarization: { summarize: jest.Mock };

  const mediaId = TEST_MEDIA_ID;

  const mediaWithTranscription = {
    ...buildMediaFixture({ status: MediaStatus.TRANSCRIBING }),
    transcription: {
      id: 'trans-1',
      mediaId,
      text: 'Hello world',
    },
  };

  const summarizationResult = buildSummarizationResult();

  beforeEach(async () => {
    prisma = createMockPrismaService();

    summarization = { summarize: jest.fn() };

    const module = await Test.createTestingModule({
      providers: [
        SummarizationProcessor,
        { provide: PrismaService, useValue: prisma },
        { provide: SUMMARIZATION_PROVIDER, useValue: summarization },
      ],
    }).compile();

    processor = module.get(SummarizationProcessor);
  });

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
        model: undefined,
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

    it('should pass summarizationModel from media to provider', async () => {
      const mediaWithModel = {
        ...mediaWithTranscription,
        summarizationModel: 'claude-haiku-4-5-20251001',
      };
      prisma.media.findUnique.mockResolvedValue(mediaWithModel);
      summarization.summarize.mockResolvedValue(summarizationResult);

      await processor.process(createMockJob({ mediaId }));

      expect(summarization.summarize).toHaveBeenCalledWith('Hello world', {
        extractActionItems: true,
        extractKeyPoints: true,
        model: 'claude-haiku-4-5-20251001',
      });
    });
  });

  describe('onFailed (inherited)', () => {
    it('should mark media as FAILED when all retries exhausted', () => {
      const job = createMockJob(
        { mediaId },
        { attemptsMade: 3, opts: { attempts: 3 } } ,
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
        { attemptsMade: 1, opts: { attempts: 3 } } ,
      );
      const error = new Error('Temporary failure');

      processor.onFailed(job, error);

      expect(prisma.media.update).not.toHaveBeenCalled();
    });
  });
});
