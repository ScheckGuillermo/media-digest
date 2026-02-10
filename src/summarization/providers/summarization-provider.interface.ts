export interface SummarizationOptions {
  type?: 'general' | 'meeting' | 'lecture' | 'podcast';
  maxLength?: number;
  extractActionItems?: boolean;
  extractKeyPoints?: boolean;
}

export interface SummarizationResult {
  text: string;
  actionItems?: string[];
  keyPoints?: string[];
}

export interface SummarizationProvider {
  summarize(
    text: string,
    options?: SummarizationOptions,
  ): Promise<SummarizationResult>;
}

export const SUMMARIZATION_PROVIDER = Symbol('SUMMARIZATION_PROVIDER');
