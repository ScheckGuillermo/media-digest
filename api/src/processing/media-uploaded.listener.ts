import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ProcessingService } from './processing.service';
import { MediaUploadedEvent } from '../media/events/media-uploaded.event';

@Injectable()
export class MediaUploadedListener {
  private readonly logger = new Logger(MediaUploadedListener.name);

  constructor(private readonly processingService: ProcessingService) {}

  @OnEvent('media.uploaded')
  async handleMediaUploaded(event: MediaUploadedEvent): Promise<void> {
    try {
      await this.processingService.processMedia(event.mediaId);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(
        `Failed to process media ${event.mediaId}: ${message}`,
        stack,
      );
    }
  }
}
