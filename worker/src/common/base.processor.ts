import { Logger } from '@nestjs/common';
import { WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Media, MediaStatus, Transcription } from '@prisma/client';
import { PrismaService } from '@mediadigest/shared';

export const RETRY_OPTIONS = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 1000 },
};

export abstract class BaseProcessor extends WorkerHost {
  protected abstract readonly logger: Logger;

  constructor(protected readonly prisma: PrismaService) {
    super();
  }

  // --- Data access helpers ---

  protected async findMediaOrFail(mediaId: string): Promise<Media> {
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
    });
    if (!media) {
      throw new Error(`Media ${mediaId} not found`);
    }
    return media;
  }

  protected requireStoragePath(
    media: Media,
  ): asserts media is Media & { storagePath: string } {
    if (!media.storagePath) {
      throw new Error(`Media ${media.id} has no storage path`);
    }
  }

  protected async findMediaWithTranscriptionOrFail(
    mediaId: string,
  ): Promise<Media & { transcription: Transcription }> {
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
      include: { transcription: true },
    });
    if (!media) {
      throw new Error(`Media ${mediaId} not found`);
    }
    if (!media.transcription) {
      throw new Error(`Media ${mediaId} has no transcription`);
    }
    return media as Media & { transcription: Transcription };
  }

  protected async updateStatus(
    mediaId: string,
    status: MediaStatus,
  ): Promise<void> {
    await this.prisma.media.update({
      where: { id: mediaId },
      data: { status },
    });
  }

  // --- Persistence helpers ---

  protected async persistTranscription(
    mediaId: string,
    result: {
      text: string;
      provider: string;
      language?: string;
      duration?: number;
      segments?: unknown;
    },
  ): Promise<void> {
    const data = {
      mediaId,
      text: result.text,
      provider: result.provider,
      language: result.language,
      duration: result.duration,
      segments: result.segments ?? undefined,
    };
    await this.prisma.transcription.upsert({
      where: { mediaId },
      create: data,
      update: data,
    });
  }

  protected async persistSummary(
    mediaId: string,
    result: {
      text: string;
      provider: string;
      keyPoints?: string[];
      actionItems?: string[];
      promptVersion?: string;
    },
  ): Promise<void> {
    const data = {
      mediaId,
      text: result.text,
      type: 'lecture',
      actionItems: result.actionItems ?? [],
      keyPoints: result.keyPoints ?? [],
      provider: result.provider,
      promptVersion: result.promptVersion,
    };
    await this.prisma.summary.upsert({
      where: { mediaId },
      create: data,
      update: data,
    });
  }

  // --- Worker events ---

  @OnWorkerEvent('completed')
  onCompleted(job: Job): void {
    this.logger.log(`Job ${job.id} (${job.name}) completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error): void {
    const isExhausted = job.attemptsMade >= (job.opts?.attempts ?? 1);

    if (isExhausted) {
      this.logger.error(
        `Job ${job.id} (${job.name}) permanently failed after ${job.attemptsMade} attempts: ${error.message}`,
      );
      this.markAsFailed(job.data.mediaId, error.message);
    } else {
      this.logger.warn(
        `Job ${job.id} (${job.name}) failed attempt ${job.attemptsMade}/${job.opts?.attempts}: ${error.message}`,
      );
    }
  }

  private markAsFailed(mediaId: string, errorMessage: string): void {
    this.prisma.media
      .update({
        where: { id: mediaId },
        data: { status: MediaStatus.FAILED, errorMessage },
      })
      .catch((dbError) => {
        this.logger.error(
          `Failed to mark media ${mediaId} as FAILED: ${dbError}`,
        );
      });
  }
}
