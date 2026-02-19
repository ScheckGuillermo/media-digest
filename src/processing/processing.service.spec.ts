import { Test } from '@nestjs/testing';
import { ProcessingService } from './processing.service';
import { PrismaService } from '../prisma/prisma.service';
import { TranscriptionService } from '../transcription/transcription.service';
import { SummarizationService } from '../summarization/summarization.service';
import { StorageService } from '../storage/storage.service';
import {
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';

describe('ProcessingService', () => {
  let service: ProcessingService;
  let prisma: {
    media: Record<string, jest.Mock>;
    transcription: Record<string, jest.Mock>;
    summary: Record<string, jest.Mock>;
  };
  let storage: { download: jest.Mock };
  let transcription: { transcribe: jest.Mock };
  let summarization: { summarize: jest.Mock };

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
        update: jest.fn(),
      },
      transcription: {
        create: jest.fn(),
      },
      summary: {
        create: jest.fn(),
      },
    };

    storage = {
      download: jest.fn(),
    };

    transcription = {
      transcribe: jest.fn(),
    };

    summarization = {
      summarize: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        ProcessingService,
        { provide: PrismaService, useValue: prisma },
        { provide: StorageService, useValue: storage },
        { provide: TranscriptionService, useValue: transcription },
        { provide: SummarizationService, useValue: summarization },
      ],
    }).compile();

    service = module.get(ProcessingService);
  });

  describe('processMedia', () => {
    it('should process PENDING media through full pipeline', async () => {
      prisma.media.findUnique.mockResolvedValue(pendingMedia);
      storage.download.mockResolvedValue(Buffer.from('audio data'));
      transcription.transcribe.mockResolvedValue(transcriptionResult);
      summarization.summarize.mockResolvedValue(summarizationResult);
      prisma.media.update.mockResolvedValue({});
      prisma.transcription.create.mockResolvedValue({});
      prisma.summary.create.mockResolvedValue({});

      await service.processMedia(mediaId);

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
      expect(prisma.transcription.create).toHaveBeenCalledWith({
        data: {
          mediaId,
          text: transcriptionResult.text,
          provider: transcriptionResult.provider,
          language: transcriptionResult.language,
          duration: transcriptionResult.duration,
          segments: transcriptionResult.segments,
        },
      });
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'SUMMARIZING' },
      });
      expect(summarization.summarize).toHaveBeenCalledWith(
        transcriptionResult.text,
        { type: 'general', extractActionItems: true, extractKeyPoints: true },
      );
      expect(prisma.summary.create).toHaveBeenCalledWith({
        data: {
          mediaId,
          text: summarizationResult.text,
          type: 'general',
          actionItems: summarizationResult.actionItems,
          keyPoints: summarizationResult.keyPoints,
          provider: summarizationResult.provider,
          promptVersion: summarizationResult.promptVersion,
        },
      });
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'COMPLETED' },
      });
    });

    it('should throw NotFoundException when media does not exist', async () => {
      prisma.media.findUnique.mockResolvedValue(null);

      await expect(service.processMedia(mediaId)).rejects.toThrow(
        NotFoundException,
      );
      expect(storage.download).not.toHaveBeenCalled();
      expect(transcription.transcribe).not.toHaveBeenCalled();
      expect(summarization.summarize).not.toHaveBeenCalled();
      expect(prisma.media.update).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException when storagePath is missing', async () => {
      prisma.media.findUnique.mockResolvedValue({
        ...pendingMedia,
        storagePath: null,
      });
      prisma.media.update.mockResolvedValue({});

      await expect(service.processMedia(mediaId)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: {
          status: 'FAILED',
          errorMessage: `Media ${mediaId} has no storage path`,
        },
      });
      expect(storage.download).not.toHaveBeenCalled();
      expect(transcription.transcribe).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when status is not PENDING', async () => {
      prisma.media.findUnique.mockResolvedValue({
        ...pendingMedia,
        status: 'COMPLETED',
      });

      await expect(service.processMedia(mediaId)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.media.update).not.toHaveBeenCalled();
      expect(storage.download).not.toHaveBeenCalled();
      expect(transcription.transcribe).not.toHaveBeenCalled();
    });

    it('should set status to FAILED when storage download fails', async () => {
      const downloadError = new Error('File not found');
      prisma.media.findUnique.mockResolvedValue(pendingMedia);
      storage.download.mockRejectedValue(downloadError);
      prisma.media.update.mockResolvedValue({});

      await expect(service.processMedia(mediaId)).rejects.toThrow(
        downloadError,
      );
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: { status: 'FAILED', errorMessage: 'File not found' },
      });
    });

    it('should set status to FAILED when transcription fails', async () => {
      const transcribeError = new Error('Transcription service unavailable');
      prisma.media.findUnique.mockResolvedValue(pendingMedia);
      storage.download.mockResolvedValue(Buffer.from('audio data'));
      prisma.media.update.mockResolvedValue({});
      transcription.transcribe.mockRejectedValue(transcribeError);

      await expect(service.processMedia(mediaId)).rejects.toThrow(
        transcribeError,
      );
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: {
          status: 'FAILED',
          errorMessage: 'Transcription service unavailable',
        },
      });
    });

    it('should persist transcription and set FAILED when summarization fails', async () => {
      const summarizeError = new Error('Summarization service error');
      prisma.media.findUnique.mockResolvedValue(pendingMedia);
      storage.download.mockResolvedValue(Buffer.from('audio data'));
      transcription.transcribe.mockResolvedValue(transcriptionResult);
      prisma.transcription.create.mockResolvedValue({});
      prisma.media.update.mockResolvedValue({});
      summarization.summarize.mockRejectedValue(summarizeError);

      await expect(service.processMedia(mediaId)).rejects.toThrow(
        summarizeError,
      );

      // Transcription should have been persisted
      expect(prisma.transcription.create).toHaveBeenCalled();
      // Status should be FAILED
      expect(prisma.media.update).toHaveBeenCalledWith({
        where: { id: mediaId },
        data: {
          status: 'FAILED',
          errorMessage: 'Summarization service error',
        },
      });
      // Summary should NOT have been created
      expect(prisma.summary.create).not.toHaveBeenCalled();
    });

    it('should transition through TRANSCRIBING → SUMMARIZING → COMPLETED in order', async () => {
      const statusTransitions: string[] = [];

      prisma.media.findUnique.mockResolvedValue(pendingMedia);
      storage.download.mockResolvedValue(Buffer.from('audio data'));
      prisma.media.update.mockImplementation(async (args) => {
        statusTransitions.push(args.data.status);
        return {};
      });
      transcription.transcribe.mockResolvedValue(transcriptionResult);
      summarization.summarize.mockResolvedValue(summarizationResult);
      prisma.transcription.create.mockResolvedValue({});
      prisma.summary.create.mockResolvedValue({});

      await service.processMedia(mediaId);

      expect(statusTransitions).toEqual([
        'TRANSCRIBING',
        'SUMMARIZING',
        'COMPLETED',
      ]);
    });
  });
});
