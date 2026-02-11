import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TranscriptionService } from '../transcription/transcription.service';
import { SummarizationService } from '../summarization/summarization.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class ProcessingService {
  private readonly logger = new Logger(ProcessingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly transcription: TranscriptionService,
    private readonly summarization: SummarizationService,
    private readonly storage: StorageService,
  ) {}

  async processMedia(mediaId: string): Promise<void> {
    // TODO: implement processing pipeline
    // 1. Fetch media from DB
    // 2. Download file from storage
    // 3. Update status to TRANSCRIBING
    // 4. Transcribe audio → save transcription
    // 5. Update status to SUMMARIZING
    // 6. Summarize text → save summary
    // 7. Update status to COMPLETED
    // On error: update status to FAILED, save errorMessage
    this.logger.log(`Processing media ${mediaId} — not yet implemented`);
  }
}
