export interface SummarizationOptions {
  maxLength?: number;
  extractActionItems?: boolean;
  extractKeyPoints?: boolean;
  model?: string;
}

export interface SummarizationResult {
  text: string;
  actionItems?: string[];
  keyPoints?: string[];
  provider: string;
  promptVersion?: string;
}

export interface SummarizationProvider {
  summarize(
    text: string,
    options?: SummarizationOptions,
  ): Promise<SummarizationResult>;
}

export const SUMMARIZATION_PROVIDER = Symbol('SUMMARIZATION_PROVIDER');
