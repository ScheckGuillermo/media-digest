export const PROCESSING_QUEUE = 'processing';

export const TRANSCRIBE_JOB = 'transcribe';
export const SUMMARIZE_JOB = 'summarize';

export interface TranscribeJobData {
  mediaId: string;
}

export interface SummarizeJobData {
  mediaId: string;
}
