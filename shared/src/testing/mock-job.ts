import { Job } from 'bullmq';

export function createMockJob<T>(
  data: T,
  overrides: Partial<Job> = {},
): Job<T> {
  return {
    id: 'job-1',
    name: 'test-job',
    data,
    attemptsMade: 1,
    opts: { attempts: 3 },
    ...overrides,
  } as unknown as Job<T>;
}
