import { formatTranscriptionMarkdown } from './transcription.formatter';
import {
  buildMediaFixture,
  buildTranscriptionResult,
} from '@mediadigest/shared';

function buildMediaWithTranscription(
  mediaOverrides: Record<string, unknown> = {},
  transcriptionOverrides: Record<string, unknown> = {},
) {
  const transcriptionResult = buildTranscriptionResult(transcriptionOverrides);
  return {
    ...buildMediaFixture(mediaOverrides as never),
    transcription: {
      id: 'trans-1',
      mediaId: 'test-media-id',
      createdAt: new Date('2025-06-15'),
      model: 'whisper-1',
      ...transcriptionResult,
      ...transcriptionOverrides,
    },
  };
}

describe('formatTranscriptionMarkdown', () => {
  it('should format all fields when populated', () => {
    const media = buildMediaWithTranscription(
      { transcriptionModel: 'whisper-1' },
      {
        language: 'en',
        duration: 65.5,
        segments: [
          { start: 0, end: 10, text: 'Hello' },
          { start: 10, end: 65.5, text: 'World' },
        ],
      },
    );

    const md = formatTranscriptionMarkdown(media as never);

    expect(md).toContain('# test.mp3 — Transcription');
    expect(md).toContain('| Language | en |');
    expect(md).toContain('| Duration | 1:05 |');
    expect(md).toContain('| Provider | openAi |');
    expect(md).toContain('| Model | whisper-1 |');
    expect(md).toContain('| Date | 2025-06-15 |');
    expect(md).toContain('## Full Text');
    expect(md).toContain('Hello world');
    expect(md).toContain('## Segments');
    expect(md).toContain('| 0:00 | 0:10 | Hello |');
    expect(md).toContain('| 0:10 | 1:05 | World |');
  });

  it('should show "Unknown" for null optional fields', () => {
    const media = buildMediaWithTranscription(
      {},
      { language: null, duration: null },
    );

    const md = formatTranscriptionMarkdown(media as never);

    expect(md).toContain('| Language | Unknown |');
    expect(md).toContain('| Duration | Unknown |');
    expect(md).toContain('| Model | Unknown |');
  });

  it('should omit segments section when segments is null', () => {
    const media = buildMediaWithTranscription({}, { segments: null });

    const md = formatTranscriptionMarkdown(media as never);

    expect(md).not.toContain('## Segments');
  });

  it('should omit segments section when segments is empty', () => {
    const media = buildMediaWithTranscription({}, { segments: [] });

    const md = formatTranscriptionMarkdown(media as never);

    expect(md).not.toContain('## Segments');
  });

  it('should format hours when duration exceeds 3600', () => {
    const media = buildMediaWithTranscription(
      {},
      {
        duration: 3661,
        segments: [{ start: 0, end: 3661, text: 'Long' }],
      },
    );

    const md = formatTranscriptionMarkdown(media as never);

    expect(md).toContain('| Duration | 1:01:01 |');
    expect(md).toContain('| 0:00 | 1:01:01 | Long |');
  });
});
