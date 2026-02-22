import { ProcessingProcessor } from './processing.processor';
import { Job } from 'bullmq';
import { TRANSCRIBE_JOB, SUMMARIZE_JOB } from '@mediadigest/shared';

describe('ProcessingProcessor', () => {
  let processor: ProcessingProcessor;
  let logSpy: jest.SpyInstance;
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    processor = new ProcessingProcessor();
    logSpy = jest.spyOn(processor['logger'], 'log').mockImplementation();
    warnSpy = jest.spyOn(processor['logger'], 'warn').mockImplementation();
    errorSpy = jest.spyOn(processor['logger'], 'error').mockImplementation();
  });

  function createMockJob(
    name: string,
    data: Record<string, unknown> = {},
    id = 'job-1',
  ): Job {
    return { id, name, data, returnvalue: undefined } as unknown as Job;
  }

  describe('process', () => {
    it('should route transcribe jobs to the transcribe handler', async () => {
      const job = createMockJob(TRANSCRIBE_JOB, { mediaId: 'media-1' });

      await processor.process(job);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('transcribe job'),
      );
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('media-1'),
      );
    });

    it('should route summarize jobs to the summarize handler', async () => {
      const job = createMockJob(SUMMARIZE_JOB, { mediaId: 'media-2' });

      await processor.process(job);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('summarize job'),
      );
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('media-2'),
      );
    });

    it('should warn on unknown job names', async () => {
      const job = createMockJob('unknown-job');

      await processor.process(job);

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('unknown-job'),
      );
    });
  });

  describe('worker events', () => {
    it('should log on job completed', () => {
      const job = createMockJob(TRANSCRIBE_JOB, {}, 'job-42');
      job.returnvalue = 'done';

      processor.onCompleted(job);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('job-42'),
      );
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining(TRANSCRIBE_JOB),
      );
    });

    it('should log on job failed', () => {
      const job = createMockJob(SUMMARIZE_JOB, {}, 'job-99');
      const error = new Error('Redis timeout');

      processor.onFailed(job, error);

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('job-99'),
      );
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Redis timeout'),
      );
    });
  });
});
