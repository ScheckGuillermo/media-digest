import { Logger } from '@nestjs/common';
import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
  PROCESSING_QUEUE,
  TRANSCRIBE_JOB,
  SUMMARIZE_JOB,
  TranscribeJobData,
  SummarizeJobData,
} from '@mediadigest/shared';

@Processor(PROCESSING_QUEUE)
export class ProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(ProcessingProcessor.name);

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
    this.logger.log(
      `Received transcribe job ${job.id} for media ${job.data.mediaId}`,
    );
  }

  private async handleSummarize(job: Job<SummarizeJobData>): Promise<void> {
    this.logger.log(
      `Received summarize job ${job.id} for media ${job.data.mediaId}`,
    );
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job): void {
    this.logger.log(
      `Job ${job.id} (${job.name}) completed with result: ${JSON.stringify(job.returnvalue)}`,
    );
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error): void {
    this.logger.error(
      `Job ${job.id} (${job.name}) failed: ${error.message}`,
    );
  }
}
