import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaService } from '../media/media.service';
import { formatTranscriptionMarkdown } from './formatters/transcription.formatter';
import { formatSummaryMarkdown } from './formatters/summary.formatter';
import { sanitizeFilename } from './formatters/filename-sanitizer';
import { ExportResult } from './types/export-result';

@Injectable()
export class ExportService {
  constructor(private readonly mediaService: MediaService) {}

  async generateTranscriptionExport(id: string): Promise<ExportResult> {
    const media = await this.mediaService.findOne(id);
    if (!media) {
      throw new NotFoundException(`Media ${id} not found`);
    }
    if (!media.transcription) {
      throw new NotFoundException(
        `Transcription not found for media ${id}`,
      );
    }

    const content = formatTranscriptionMarkdown(
      media as typeof media & {
        transcription: NonNullable<typeof media.transcription>;
      },
    );
    const baseName = sanitizeFilename(
      media.originalName.replace(/\.[^.]+$/, ''),
    );

    return {
      content,
      filename: `${baseName}-transcription.md`,
      contentType: 'text/markdown; charset=utf-8',
    };
  }

  async generateSummaryExport(id: string): Promise<ExportResult> {
    const media = await this.mediaService.findOne(id);
    if (!media) {
      throw new NotFoundException(`Media ${id} not found`);
    }
    if (!media.summary) {
      throw new NotFoundException(`Summary not found for media ${id}`);
    }

    const content = formatSummaryMarkdown(
      media as typeof media & { summary: NonNullable<typeof media.summary> },
    );
    const baseName = sanitizeFilename(
      media.originalName.replace(/\.[^.]+$/, ''),
    );

    return {
      content,
      filename: `${baseName}-summary.md`,
      contentType: 'text/markdown; charset=utf-8',
    };
  }
}
