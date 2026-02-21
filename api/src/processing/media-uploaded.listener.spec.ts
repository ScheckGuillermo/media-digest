import { Test } from '@nestjs/testing';
import { Logger } from '@nestjs/common';
import { MediaUploadedListener } from './media-uploaded.listener';
import { ProcessingService } from './processing.service';
import { MediaUploadedEvent } from '../media/events/media-uploaded.event';

describe('MediaUploadedListener', () => {
  let listener: MediaUploadedListener;
  let processingService: Record<string, jest.Mock>;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(async () => {
    processingService = {
      processMedia: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        MediaUploadedListener,
        { provide: ProcessingService, useValue: processingService },
      ],
    }).compile();

    listener = module.get(MediaUploadedListener);
    loggerErrorSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('should call processMedia with correct mediaId', async () => {
    const event = new MediaUploadedEvent('media-1');

    await listener.handleMediaUploaded(event);

    expect(processingService.processMedia).toHaveBeenCalledWith('media-1');
  });

  it('should catch errors and not rethrow', async () => {
    const event = new MediaUploadedEvent('media-2');
    processingService.processMedia.mockRejectedValue(
      new Error('Processing failed'),
    );

    await expect(
      listener.handleMediaUploaded(event),
    ).resolves.toBeUndefined();
  });

  it('should log errors via Logger.error()', async () => {
    const event = new MediaUploadedEvent('media-3');
    const error = new Error('Processing failed');
    error.stack = 'stack-trace';
    processingService.processMedia.mockRejectedValue(error);

    await listener.handleMediaUploaded(event);

    expect(loggerErrorSpy).toHaveBeenCalledWith(
      'Failed to process media media-3: Processing failed',
      'stack-trace',
    );
  });
});
