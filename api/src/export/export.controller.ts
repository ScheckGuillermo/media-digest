import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { ExportService } from './export.service';
import { FormatValidationPipe } from './pipes/format-validation.pipe';

@Controller('media')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get(':id/transcription/export')
  async exportTranscription(
    @Param('id') id: string,
    @Query('format', FormatValidationPipe) format: string,
    @Res() res: Response,
  ) {
    const result = await this.exportService.generateTranscriptionExport(id);
    res.set({
      'Content-Type': result.contentType,
      'Content-Disposition': `attachment; filename="${result.filename}"`,
    });
    res.send(result.content);
  }

  @Get(':id/summary/export')
  async exportSummary(
    @Param('id') id: string,
    @Query('format', FormatValidationPipe) format: string,
    @Res() res: Response,
  ) {
    const result = await this.exportService.generateSummaryExport(id);
    res.set({
      'Content-Type': result.contentType,
      'Content-Disposition': `attachment; filename="${result.filename}"`,
    });
    res.send(result.content);
  }
}
