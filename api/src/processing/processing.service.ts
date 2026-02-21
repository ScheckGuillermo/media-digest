import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Media, MediaStatus } from '@prisma/client';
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
    const media = await this.validateMedia(mediaId);

    try {
      const buffer = await this.storage.download(media.storagePath);

      await this.updateStatus(mediaId, MediaStatus.TRANSCRIBING);

      const result = await this.transcription.transcribe(
        buffer,
        media.mimeType,
      );

      await this.prisma.transcription.create({
        data: {
          mediaId,
          text: result.text,
          provider: result.provider,
          language: result.language,
          duration: result.duration,
          segments: result.segments ?? undefined,
        },
      });

      await this.updateStatus(mediaId, MediaStatus.SUMMARIZING);

      const summary = await this.summarization.summarize(result.text, {
        type: 'general',
        extractActionItems: true,
        extractKeyPoints: true,
      });

      await this.prisma.summary.create({
        data: {
          mediaId,
          text: summary.text,
          type: 'general',
          actionItems: summary.actionItems ?? [],
          keyPoints: summary.keyPoints ?? [],
          provider: summary.provider,
          promptVersion: summary.promptVersion,
        },
      });

      await this.updateStatus(mediaId, MediaStatus.COMPLETED);
      this.logger.log(`Successfully processed media ${mediaId}`);
    } catch (error) {
      await this.markAsFailed(mediaId, error);
      throw error;
    }
  }

  private async validateMedia(
    mediaId: string,
  ): Promise<Media & { storagePath: string }> {
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
    });

    if (!media) {
      throw new NotFoundException(`Media ${mediaId} not found`);
    }

    if (media.status !== MediaStatus.PENDING) {
      throw new ConflictException(
        `Media ${mediaId} is not in PENDING status (current: ${media.status})`,
      );
    }

    if (!media.storagePath) {
      await this.markAsFailed(mediaId, `Media ${mediaId} has no storage path`);
      throw new InternalServerErrorException(
        `Media ${mediaId} has no storage path`,
      );
    }

    return media as Media & { storagePath: string };
  }

  private async updateStatus(
    mediaId: string,
    status: MediaStatus,
  ): Promise<void> {
    await this.prisma.media.update({
      where: { id: mediaId },
      data: { status },
    });
  }

  private async markAsFailed(
    mediaId: string,
    error: unknown,
  ): Promise<void> {
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    try {
      await this.prisma.media.update({
        where: { id: mediaId },
        data: { status: MediaStatus.FAILED, errorMessage },
      });
    } catch (dbError) {
      this.logger.error(
        `Failed to update media ${mediaId} status to FAILED: ${dbError}`,
      );
    }
  }
}
