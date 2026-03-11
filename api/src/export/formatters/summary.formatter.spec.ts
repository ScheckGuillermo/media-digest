import { formatSummaryMarkdown } from './summary.formatter';
import {
  buildMediaFixture,
  buildSummarizationResult,
} from '@mediadigest/shared';

function buildMediaWithSummary(
  mediaOverrides: Record<string, unknown> = {},
  summaryOverrides: Record<string, unknown> = {},
) {
  const summaryResult = buildSummarizationResult(summaryOverrides);
  return {
    ...buildMediaFixture(mediaOverrides as never),
    summary: {
      id: 'sum-1',
      mediaId: 'test-media-id',
      type: 'lecture',
      createdAt: new Date('2025-06-15'),
      model: 'claude-haiku-4-5-20251001',
      ...summaryResult,
      ...summaryOverrides,
    },
  };
}

describe('formatSummaryMarkdown', () => {
  it('should format all fields when populated', () => {
    const media = buildMediaWithSummary(
      { summarizationModel: 'claude-haiku-4-5-20251001' },
      {
        keyPoints: ['Point A', 'Point B'],
        actionItems: ['Do X', 'Do Y'],
        promptVersion: '2.0.0',
      },
    );

    const md = formatSummaryMarkdown(media as never);

    expect(md).toContain('# test.mp3 — Summary');
    expect(md).toContain('| Type | lecture |');
    expect(md).toContain('| Provider | claude |');
    expect(md).toContain('| Model | claude-haiku-4-5-20251001 |');
    expect(md).toContain('| Prompt Version | 2.0.0 |');
    expect(md).toContain('| Date | 2025-06-15 |');
    expect(md).toContain('## Summary');
    expect(md).toContain('Summary of the transcription.');
    expect(md).toContain('## Key Points');
    expect(md).toContain('- Point A');
    expect(md).toContain('- Point B');
    expect(md).toContain('## Action Items');
    expect(md).toContain('- [ ] Do X');
    expect(md).toContain('- [ ] Do Y');
  });

  it('should show "Unknown" for null model and prompt version', () => {
    const media = buildMediaWithSummary({}, { promptVersion: null });

    const md = formatSummaryMarkdown(media as never);

    expect(md).toContain('| Model | Unknown |');
    expect(md).toContain('| Prompt Version | Unknown |');
  });

  it('should omit key points section when null', () => {
    const media = buildMediaWithSummary({}, { keyPoints: null });

    const md = formatSummaryMarkdown(media as never);

    expect(md).not.toContain('## Key Points');
  });

  it('should omit action items section when empty', () => {
    const media = buildMediaWithSummary({}, { actionItems: [] });

    const md = formatSummaryMarkdown(media as never);

    expect(md).not.toContain('## Action Items');
  });

  it('should omit both optional sections when both are null', () => {
    const media = buildMediaWithSummary(
      {},
      { keyPoints: null, actionItems: null },
    );

    const md = formatSummaryMarkdown(media as never);

    expect(md).not.toContain('## Key Points');
    expect(md).not.toContain('## Action Items');
  });
});
