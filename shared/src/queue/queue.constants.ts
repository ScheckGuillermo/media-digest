export const TRANSCRIPTION_QUEUE = 'transcription';
export const SUMMARIZATION_QUEUE = 'summarization';

export const TRANSCRIBE_JOB = 'transcribe';
export const SUMMARIZE_JOB = 'summarize';

export interface TranscribeJobData {
  mediaId: string;
}

export interface SummarizeJobData {
  mediaId: string;
}
