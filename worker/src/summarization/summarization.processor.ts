import { Inject, Logger } from '@nestjs/common';
import { Processor } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService, SUMMARIZATION_QUEUE, SummarizeJobData } from '@mediadigest/shared';
import { BaseProcessor } from '../common/base.processor';
import {
  SummarizationProvider,
  SUMMARIZATION_PROVIDER,
} from './providers/summarization-provider.interface';

@Processor(SUMMARIZATION_QUEUE)
export class SummarizationProcessor extends BaseProcessor {
  protected readonly logger = new Logger(SummarizationProcessor.name);

  constructor(
    prisma: PrismaService,
    @Inject(SUMMARIZATION_PROVIDER)
    private readonly summarization: SummarizationProvider,
  ) {
    super(prisma);
  }

  async process(job: Job<SummarizeJobData>) {
    const { mediaId } = job.data;
    this.logger.log(`Processing summarize job for media ${mediaId}`);

    const media = await this.findMediaWithTranscriptionOrFail(mediaId);
    await this.updateStatus(mediaId, 'SUMMARIZING');

    const summary = await this.summarization.summarize(
      media.transcription.text,
      {
        extractActionItems: true,
        extractKeyPoints: true,
        model: media.summarizationModel ?? undefined,
      },
    );
    await this.persistSummary(mediaId, summary);
    await this.updateStatus(mediaId, 'COMPLETED');

    this.logger.log(`Processing complete for media ${mediaId}`);

    return {
      mediaId,
      keyPoints: summary.keyPoints?.length ?? 0,
      actionItems: summary.actionItems?.length ?? 0,
      provider: summary.provider,
      promptVersion: summary.promptVersion,
    };
  }
}
