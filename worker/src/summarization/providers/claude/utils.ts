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
        description:
          'Structured summary of the lecture covering main topics, key concepts, and their relationships',
      },
      keyPoints: {
        type: 'array',
        items: { type: 'string' },
        description:
          'Key concepts, definitions, and learning objectives from the lecture',
      },
      actionItems: {
        type: 'array',
        items: { type: 'string' },
        description:
          'Assignments, readings, due dates, or tasks mentioned by the instructor',
      },
    },
    required: ['text', 'keyPoints', 'actionItems'],
  },
};
