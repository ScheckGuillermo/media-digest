import { Tool } from '@anthropic-ai/sdk/resources/messages';

export const ANTHROPIC_CLIENT = Symbol('ANTHROPIC_CLIENT');

export const SUMMARY_TOOL: Tool = {
  name: 'save_summary',
  description: 'Save the structured summary of the transcription',
  input_schema: {
    type: 'object' as const,
    properties: {
      text: {
        type: 'string',
        description: 'Concise summary of the transcription',
      },
      keyPoints: {
        type: 'array',
        items: { type: 'string' },
        description: 'Key points extracted from the transcription',
      },
      actionItems: {
        type: 'array',
        items: { type: 'string' },
        description: 'Action items identified in the transcription',
      },
    },
    required: ['text', 'keyPoints', 'actionItems'],
  },
};
