import { Media, Transcription } from '@prisma/client';

type MediaWithTranscription = Media & { transcription: Transcription };

function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

export function formatTranscriptionMarkdown(
  media: MediaWithTranscription,
): string {
  const { transcription } = media;
  const lines: string[] = [];

  lines.push(`# ${media.originalName} — Transcription`);
  lines.push('');

  lines.push('| Field | Value |');
  lines.push('|-------|-------|');
  lines.push(`| Language | ${transcription.language ?? 'Unknown'} |`);
  lines.push(
    `| Duration | ${transcription.duration != null ? formatTimestamp(transcription.duration) : 'Unknown'} |`,
  );
  lines.push(`| Provider | ${transcription.provider} |`);
  lines.push(`| Model | ${media.transcriptionModel ?? 'Unknown'} |`);
  lines.push(
    `| Date | ${transcription.createdAt.toISOString().split('T')[0]} |`,
  );
  lines.push('');

  lines.push('## Full Text');
  lines.push('');
  lines.push(transcription.text);

  const segments = transcription.segments as
    | { start: number; end: number; text: string }[]
    | null;

  if (segments && segments.length > 0) {
    lines.push('');
    lines.push('## Segments');
    lines.push('');
    lines.push('| Start | End | Text |');
    lines.push('|-------|-----|------|');
    for (const seg of segments) {
      lines.push(
        `| ${formatTimestamp(seg.start)} | ${formatTimestamp(seg.end)} | ${seg.text} |`,
      );
    }
  }

  lines.push('');
  return lines.join('\n');
}
