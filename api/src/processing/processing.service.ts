import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  TRANSCRIPTION_QUEUE,
  TRANSCRIBE_JOB,
  TranscribeJobData,
} from '@mediadigest/shared';

@Injectable()
export class ProcessingService {
  private readonly logger = new Logger(ProcessingService.name);

  constructor(
    @InjectQueue(TRANSCRIPTION_QUEUE) private readonly queue: Queue,
  ) {}

  async process(mediaId: string): Promise<void> {
    await this.queue.add(
      TRANSCRIBE_JOB,
      { mediaId } satisfies TranscribeJobData,
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
      },
    );
    this.logger.log(`Enqueued transcribe job for media ${mediaId}`);
  }
}
