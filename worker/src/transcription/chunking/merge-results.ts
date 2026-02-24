import { TranscriptionResult } from '../providers/transcription-provider.interface';

export interface ChunkTranscription {
  result: TranscriptionResult;
  startTime: number;
}

export function mergeTranscriptionResults(
  chunks: ChunkTranscription[],
): TranscriptionResult {
  if (chunks.length === 1) {
    return chunks[0].result;
  }

  const first = chunks[0].result;

  const text = chunks.map((c) => c.result.text).join(' ');
  const duration = chunks.reduce((sum, c) => sum + (c.result.duration ?? 0), 0);

  const hasSegments = chunks.some(
    (c) => c.result.segments && c.result.segments.length > 0,
  );

  const segments = hasSegments
    ? chunks.flatMap((c) =>
        (c.result.segments ?? []).map((seg) => ({
          start: seg.start + c.startTime,
          end: seg.end + c.startTime,
          text: seg.text,
        })),
      )
    : undefined;

  return {
    text,
    provider: first.provider,
    language: first.language,
    duration: duration || undefined,
    segments,
  };
}
