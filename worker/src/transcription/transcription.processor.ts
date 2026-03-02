import { Inject, Logger } from '@nestjs/common';
import { Processor, InjectQueue } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import * as fs from 'fs/promises';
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
  TranscriptionResult,
  TRANSCRIPTION_PROVIDER,
} from './providers/transcription-provider.interface';
import { AudioChunkerService } from './chunking/audio-chunker.service';
import {
  mergeTranscriptionResults,
  ChunkTranscription,
} from './chunking/merge-results';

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
    private readonly chunker: AudioChunkerService,
  ) {
    super(prisma);
  }

  async process(job: Job<TranscribeJobData>) {
    const { mediaId } = job.data;
    this.logger.log(`Processing transcribe job for media ${mediaId}`);

    const media = await this.findMediaOrFail(mediaId);
    this.requireStoragePath(media);

    await this.updateStatus(mediaId, 'TRANSCRIBING');

    const model = media.transcriptionModel ?? undefined;

    const result =
      media.size <= this.transcription.maxFileSize(model)
        ? await this.transcribeDirect(media.storagePath, media.mimeType, model)
        : await this.transcribeChunked(
            media.storagePath,
            media.mimeType,
            mediaId,
            model,
          );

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

  private async transcribeDirect(
    storagePath: string,
    mimeType: string,
    model?: string,
  ): Promise<TranscriptionResult> {
    const buffer = await this.storage.download(storagePath);
    return this.transcription.transcribe(buffer, mimeType, model);
  }

  private async transcribeChunked(
    storagePath: string,
    mimeType: string,
    mediaId: string,
    model?: string,
  ): Promise<TranscriptionResult> {
    const filePath = this.storage.getFilePath(storagePath);
    const maxChunkBytes = this.transcription.maxFileSize(model);

    this.logger.log(
      `File exceeds provider limit, chunking media ${mediaId}`,
    );

    const chunks = await this.chunker.split(filePath, maxChunkBytes, mimeType);

    try {
      const chunkResults: ChunkTranscription[] = [];

      for (const chunk of chunks) {
        const buffer = await fs.readFile(chunk.path);
        const result = await this.transcription.transcribe(buffer, 'audio/ogg', model);
        chunkResults.push({ result, startTime: chunk.startTime });
      }

      return mergeTranscriptionResults(chunkResults);
    } finally {
      await this.chunker.cleanup(chunks);
    }
  }
}
