import { SummarizationOptions } from '../providers/summarization-provider.interface';

export const PROMPT_VERSION = '1.0.0';

const TYPE_INSTRUCTIONS: Record<string, string> = {
  general:
    'Focus on capturing the overall meaning, main themes, and most important points. Provide a balanced summary that gives a clear picture of the full content.',
  meeting:
    'Focus on decisions made, action items with owners when mentioned, follow-up tasks, and key discussion points. Prioritize actionable outcomes over general discussion.',
  lecture:
    'Focus on key concepts, learning objectives, and the structural organization of ideas. Highlight definitions, examples, and relationships between topics.',
  podcast:
    'Focus on discussion highlights, guest perspectives, notable opinions, and key topics covered. Capture the conversational insights and interesting takeaways.',
};

export function buildSystemPrompt(
  type?: SummarizationOptions['type'],
  maxLength?: number,
): string {
  const contentType = type || 'general';

  const parts = [
    'You are a summarization assistant. Your job is to analyze a transcription and produce a structured summary with key points and action items.',
    '',
    TYPE_INSTRUCTIONS[contentType],
  ];

  if (maxLength) {
    parts.push('', `Keep your summary under ${maxLength} words.`);
  }

  return parts.join('\n');
}
