import { Logger } from '@nestjs/common';
import { Processor, WorkerHost, OnWorkerEvent, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { Media, MediaStatus, Transcription } from '@prisma/client';
import {
  PrismaService,
  StorageService,
  PROCESSING_QUEUE,
  TRANSCRIBE_JOB,
  SUMMARIZE_JOB,
  TranscribeJobData,
  SummarizeJobData,
} from '@mediadigest/shared';
import { TranscriptionService } from './transcription/transcription.service';
import { SummarizationService } from './summarization/summarization.service';

const RETRY_OPTIONS = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 1000 },
};

@Processor(PROCESSING_QUEUE)
export class ProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(ProcessingProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly transcription: TranscriptionService,
    private readonly summarization: SummarizationService,
    @InjectQueue(PROCESSING_QUEUE) private readonly queue: Queue,
  ) {
    super();
  }

  async process(job: Job<TranscribeJobData | SummarizeJobData>): Promise<void> {
    switch (job.name) {
      case TRANSCRIBE_JOB:
        await this.handleTranscribe(job as Job<TranscribeJobData>);
        break;
      case SUMMARIZE_JOB:
        await this.handleSummarize(job as Job<SummarizeJobData>);
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }

  private async handleTranscribe(job: Job<TranscribeJobData>): Promise<void> {
    const { mediaId } = job.data;
    this.logger.log(`Processing transcribe job for media ${mediaId}`);

    const media = await this.findMediaOrFail(mediaId);
    this.requireStoragePath(media);

    const buffer = await this.storage.download(media.storagePath!);
    await this.updateStatus(mediaId, MediaStatus.TRANSCRIBING);

    const result = await this.transcription.transcribe(buffer, media.mimeType);
    await this.persistTranscription(mediaId, result);
    await this.enqueueSummarize(mediaId);

    this.logger.log(`Transcription complete for media ${mediaId}, enqueued summarize job`);
  }

  private async handleSummarize(job: Job<SummarizeJobData>): Promise<void> {
    const { mediaId } = job.data;
    this.logger.log(`Processing summarize job for media ${mediaId}`);

    const media = await this.findMediaWithTranscriptionOrFail(mediaId);
    await this.updateStatus(mediaId, MediaStatus.SUMMARIZING);

    const summary = await this.summarization.summarize(
      media.transcription!.text,
      { extractActionItems: true, extractKeyPoints: true },
    );
    await this.persistSummary(mediaId, summary);
    await this.updateStatus(mediaId, MediaStatus.COMPLETED);

    this.logger.log(`Processing complete for media ${mediaId}`);
  }

  // --- Data access helpers ---

  private async findMediaOrFail(mediaId: string): Promise<Media> {
    const media = await this.prisma.media.findUnique({
      where: { id: mediaId },
    });
    if (!media) {
      throw new Error(`Media ${mediaId} not found`);
    }
    return media;
  }

  private requireStoragePath(media: Media): asserts media is Media & { storagePath: string } {
    if (!media.storagePath) {
      throw new Error(`Media ${media.id} has no storage path`);
    }
  }

  private async findMediaWithTranscriptionOrFail(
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

  private async updateStatus(mediaId: string, status: MediaStatus): Promise<void> {
    await this.prisma.media.update({
      where: { id: mediaId },
      data: { status },
    });
  }

  // --- Persistence helpers ---

  private async persistTranscription(
    mediaId: string,
    result: { text: string; provider: string; language?: string; duration?: number; segments?: unknown },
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

  private async persistSummary(
    mediaId: string,
    result: { text: string; provider: string; keyPoints?: string[]; actionItems?: string[]; promptVersion?: string },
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

  private async enqueueSummarize(mediaId: string): Promise<void> {
    await this.queue.add(
      SUMMARIZE_JOB,
      { mediaId } satisfies SummarizeJobData,
      RETRY_OPTIONS,
    );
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
        this.logger.error(`Failed to mark media ${mediaId} as FAILED: ${dbError}`);
      });
  }
}
