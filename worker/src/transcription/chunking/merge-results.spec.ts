import { mergeTranscriptionResults, ChunkTranscription } from './merge-results';

describe('mergeTranscriptionResults', () => {
  it('should return the single result unchanged for one chunk', () => {
    const chunk: ChunkTranscription = {
      result: {
        text: 'Hello world',
        provider: 'openAi',
        language: 'en',
        duration: 10,
        segments: [{ start: 0, end: 10, text: 'Hello world' }],
      },
      startTime: 0,
    };

    const merged = mergeTranscriptionResults([chunk]);

    expect(merged).toBe(chunk.result);
  });

  it('should concatenate text from multiple chunks', () => {
    const chunks: ChunkTranscription[] = [
      {
        result: { text: 'First chunk', provider: 'openAi', language: 'en', duration: 10 },
        startTime: 0,
      },
      {
        result: { text: 'Second chunk', provider: 'openAi', language: 'en', duration: 15 },
        startTime: 10,
      },
    ];

    const merged = mergeTranscriptionResults(chunks);

    expect(merged.text).toBe('First chunk Second chunk');
  });

  it('should sum durations from all chunks', () => {
    const chunks: ChunkTranscription[] = [
      {
        result: { text: 'A', provider: 'openAi', duration: 10 },
        startTime: 0,
      },
      {
        result: { text: 'B', provider: 'openAi', duration: 15 },
        startTime: 10,
      },
      {
        result: { text: 'C', provider: 'openAi', duration: 5 },
        startTime: 25,
      },
    ];

    const merged = mergeTranscriptionResults(chunks);

    expect(merged.duration).toBe(30);
  });

  it('should offset segment timestamps by chunk startTime', () => {
    const chunks: ChunkTranscription[] = [
      {
        result: {
          text: 'Hello',
          provider: 'openAi',
          language: 'en',
          duration: 10,
          segments: [
            { start: 0, end: 5, text: 'Hello' },
            { start: 5, end: 10, text: ' there' },
          ],
        },
        startTime: 0,
      },
      {
        result: {
          text: 'World',
          provider: 'openAi',
          language: 'en',
          duration: 8,
          segments: [
            { start: 0, end: 4, text: 'World' },
            { start: 4, end: 8, text: ' end' },
          ],
        },
        startTime: 10,
      },
    ];

    const merged = mergeTranscriptionResults(chunks);

    expect(merged.segments).toEqual([
      { start: 0, end: 5, text: 'Hello' },
      { start: 5, end: 10, text: ' there' },
      { start: 10, end: 14, text: 'World' },
      { start: 14, end: 18, text: ' end' },
    ]);
  });

  it('should use language and provider from the first chunk', () => {
    const chunks: ChunkTranscription[] = [
      {
        result: { text: 'A', provider: 'openAi', language: 'en', duration: 10 },
        startTime: 0,
      },
      {
        result: { text: 'B', provider: 'openAi', language: 'fr', duration: 10 },
        startTime: 10,
      },
    ];

    const merged = mergeTranscriptionResults(chunks);

    expect(merged.provider).toBe('openAi');
    expect(merged.language).toBe('en');
  });

  it('should return undefined segments when no chunks have segments', () => {
    const chunks: ChunkTranscription[] = [
      {
        result: { text: 'A', provider: 'openAi', duration: 10 },
        startTime: 0,
      },
      {
        result: { text: 'B', provider: 'openAi', duration: 10 },
        startTime: 10,
      },
    ];

    const merged = mergeTranscriptionResults(chunks);

    expect(merged.segments).toBeUndefined();
  });

  it('should handle chunks with empty segments arrays', () => {
    const chunks: ChunkTranscription[] = [
      {
        result: { text: 'A', provider: 'openAi', duration: 10, segments: [] },
        startTime: 0,
      },
      {
        result: { text: 'B', provider: 'openAi', duration: 10, segments: [] },
        startTime: 10,
      },
    ];

    const merged = mergeTranscriptionResults(chunks);

    expect(merged.segments).toBeUndefined();
  });

  it('should return undefined duration when no chunks have duration', () => {
    const chunks: ChunkTranscription[] = [
      {
        result: { text: 'A', provider: 'openAi' },
        startTime: 0,
      },
      {
        result: { text: 'B', provider: 'openAi' },
        startTime: 10,
      },
    ];

    const merged = mergeTranscriptionResults(chunks);

    expect(merged.duration).toBeUndefined();
  });
});
