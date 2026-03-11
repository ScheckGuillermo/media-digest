import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ExportService } from './export.service';
import { MediaService } from '../media/media.service';
import {
  buildMediaFixture,
  buildTranscriptionResult,
  buildSummarizationResult,
  TEST_MEDIA_ID,
} from '@mediadigest/shared';
import { MediaStatus } from '@prisma/client';

describe('ExportService', () => {
  let service: ExportService;
  let mediaService: Record<string, jest.Mock>;

  beforeEach(async () => {
    mediaService = {
      findOne: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        ExportService,
        { provide: MediaService, useValue: mediaService },
      ],
    }).compile();

    service = module.get(ExportService);
  });

  function mediaWithTranscription() {
    return {
      ...buildMediaFixture({ status: MediaStatus.COMPLETED }),
      transcription: {
        id: 'trans-1',
        mediaId: TEST_MEDIA_ID,
        createdAt: new Date('2025-06-15'),
        ...buildTranscriptionResult(),
      },
      summary: null,
    };
  }

  function mediaWithSummary() {
    return {
      ...buildMediaFixture({ status: MediaStatus.COMPLETED }),
      transcription: null,
      summary: {
        id: 'sum-1',
        mediaId: TEST_MEDIA_ID,
        type: 'lecture',
        createdAt: new Date('2025-06-15'),
        ...buildSummarizationResult(),
      },
    };
  }

  describe('generateTranscriptionExport', () => {
    it('should return markdown export result', async () => {
      mediaService.findOne.mockResolvedValue(mediaWithTranscription());

      const result = await service.generateTranscriptionExport(TEST_MEDIA_ID);

      expect(result.filename).toBe('test-transcription.md');
      expect(result.contentType).toBe('text/markdown; charset=utf-8');
      expect(result.content).toContain('# test.mp3 — Transcription');
    });

    it('should throw NotFoundException when media not found', async () => {
      mediaService.findOne.mockResolvedValue(null);

      await expect(
        service.generateTranscriptionExport('nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when transcription is null', async () => {
      mediaService.findOne.mockResolvedValue({
        ...buildMediaFixture(),
        transcription: null,
        summary: null,
      });

      await expect(
        service.generateTranscriptionExport(TEST_MEDIA_ID),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('generateSummaryExport', () => {
    it('should return markdown export result', async () => {
      mediaService.findOne.mockResolvedValue(mediaWithSummary());

      const result = await service.generateSummaryExport(TEST_MEDIA_ID);

      expect(result.filename).toBe('test-summary.md');
      expect(result.contentType).toBe('text/markdown; charset=utf-8');
      expect(result.content).toContain('# test.mp3 — Summary');
    });

    it('should throw NotFoundException when media not found', async () => {
      mediaService.findOne.mockResolvedValue(null);

      await expect(
        service.generateSummaryExport('nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when summary is null', async () => {
      mediaService.findOne.mockResolvedValue({
        ...buildMediaFixture(),
        transcription: null,
        summary: null,
      });

      await expect(
        service.generateSummaryExport(TEST_MEDIA_ID),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
