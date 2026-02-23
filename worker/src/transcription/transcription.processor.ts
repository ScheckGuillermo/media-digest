import { Inject, Logger } from '@nestjs/common';
import { Processor, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import {
  PrismaService,
  StorageService,
  TRANSCRIPTION_QUEUE,
  SUMMARIZATION_QUEUE,
  SUMMARIZE_JOB,
  TranscribeJobData,
  SummarizeJobData,
} from '@mediadigest/shared';
import { BaseProcessor, RETRY_OPTIONS } from '../common/base.processor';
import {
  TranscriptionProvider,
  TRANSCRIPTION_PROVIDER,
} from './providers/transcription-provider.interface';

@Processor(TRANSCRIPTION_QUEUE)
export class TranscriptionProcessor extends BaseProcessor {
  protected readonly logger = new Logger(TranscriptionProcessor.name);

  constructor(
    prisma: PrismaService,
    private readonly storage: StorageService,
    @Inject(TRANSCRIPTION_PROVIDER)
    private readonly transcription: TranscriptionProvider,
    @InjectQueue(SUMMARIZATION_QUEUE)
    private readonly summarizationQueue: Queue,
  ) {
    super(prisma);
  }

  async process(job: Job<TranscribeJobData>) {
    const { mediaId } = job.data;
    this.logger.log(`Processing transcribe job for media ${mediaId}`);

    const media = await this.findMediaOrFail(mediaId);
    this.requireStoragePath(media);

    const buffer = await this.storage.download(media.storagePath);
    await this.updateStatus(mediaId, 'TRANSCRIBING');

    const result = await this.transcription.transcribe(buffer, media.mimeType);
    await this.persistTranscription(mediaId, result);

    await this.summarizationQueue.add(
      SUMMARIZE_JOB,
      { mediaId } satisfies SummarizeJobData,
      RETRY_OPTIONS,
    );

    this.logger.log(
      `Transcription complete for media ${mediaId}, enqueued summarize job`,
    );

    return {
      mediaId,
      language: result.language,
      duration: result.duration,
      segments: result.segments?.length ?? 0,
      provider: result.provider,
    };
  }
}
