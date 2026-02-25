import { Test } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bullmq';
import { ProcessingService } from './processing.service';
import {
  TRANSCRIPTION_QUEUE,
  TRANSCRIBE_JOB,
  createMockQueue,
  MockQueue,
} from '@mediadigest/shared';

describe('ProcessingService', () => {
  let service: ProcessingService;
  let queue: MockQueue;

  beforeEach(async () => {
    queue = createMockQueue();

    const module = await Test.createTestingModule({
      providers: [
        ProcessingService,
        { provide: getQueueToken(TRANSCRIPTION_QUEUE), useValue: queue },
      ],
    }).compile();

    service = module.get(ProcessingService);
  });

  describe('process', () => {
    it('should enqueue a transcribe job with retry options', async () => {
      await service.process('media-1');

      expect(queue.add).toHaveBeenCalledWith(
        TRANSCRIBE_JOB,
        { mediaId: 'media-1' },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
        },
      );
    });

    it('should enqueue exactly one job per call', async () => {
      await service.process('media-2');

      expect(queue.add).toHaveBeenCalledTimes(1);
    });
  });
});
