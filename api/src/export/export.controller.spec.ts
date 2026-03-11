import { Test } from '@nestjs/testing';
import { ExportController } from './export.controller';
import { ExportService } from './export.service';
import { ExportResult } from './types/export-result';

describe('ExportController', () => {
  let controller: ExportController;
  let exportService: Record<string, jest.Mock>;
  let mockResponse: { set: jest.Mock; send: jest.Mock };

  beforeEach(async () => {
    exportService = {
      generateTranscriptionExport: jest.fn(),
      generateSummaryExport: jest.fn(),
    };

    const module = await Test.createTestingModule({
      controllers: [ExportController],
      providers: [{ provide: ExportService, useValue: exportService }],
    }).compile();

    controller = module.get(ExportController);
    mockResponse = { set: jest.fn(), send: jest.fn() };
  });

  describe('exportTranscription', () => {
    it('should set headers and send content', async () => {
      const result: ExportResult = {
        content: '# Transcription',
        filename: 'test-transcription.md',
        contentType: 'text/markdown; charset=utf-8',
      };
      exportService.generateTranscriptionExport.mockResolvedValue(result);

      await controller.exportTranscription(
        'media-1',
        'md',
        mockResponse as never,
      );

      expect(exportService.generateTranscriptionExport).toHaveBeenCalledWith(
        'media-1',
      );
      expect(mockResponse.set).toHaveBeenCalledWith({
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="test-transcription.md"',
      });
      expect(mockResponse.send).toHaveBeenCalledWith('# Transcription');
    });
  });

  describe('exportSummary', () => {
    it('should set headers and send content', async () => {
      const result: ExportResult = {
        content: '# Summary',
        filename: 'test-summary.md',
        contentType: 'text/markdown; charset=utf-8',
      };
      exportService.generateSummaryExport.mockResolvedValue(result);

      await controller.exportSummary(
        'media-1',
        'md',
        mockResponse as never,
      );

      expect(exportService.generateSummaryExport).toHaveBeenCalledWith(
        'media-1',
      );
      expect(mockResponse.set).toHaveBeenCalledWith({
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="test-summary.md"',
      });
      expect(mockResponse.send).toHaveBeenCalledWith('# Summary');
    });
  });
});
