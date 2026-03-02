import type { TranscriptionSegment } from '@/types/media';
import { formatTimestamp } from '@/lib/format';

interface TranscriptReaderProps {
  text: string;
  segments: TranscriptionSegment[] | null;
}

export function TranscriptReader({ text, segments }: TranscriptReaderProps) {
  if (!segments || segments.length === 0) {
    return (
      <article className="rounded-lg border border-surface-600 bg-surface-800 p-6 sm:p-8">
        <p className="whitespace-pre-wrap font-sans text-base leading-relaxed text-surface-100">
          {text}
        </p>
      </article>
    );
  }

  return (
    <article className="rounded-lg border border-surface-600 bg-surface-800 p-6 sm:p-8">
      <div className="space-y-4" style={{ contentVisibility: 'auto' }}>
        {segments.map((segment, i) => (
          <div
            key={i}
            className="group flex gap-4 rounded-md px-2 py-1 transition-colors hover:bg-surface-700/50"
          >
            <span className="shrink-0 pt-0.5 font-mono text-xs text-surface-400 group-hover:text-accent-400">
              {formatTimestamp(segment.start)}
            </span>
            <p className="text-base leading-relaxed text-surface-100">
              {segment.text}
            </p>
          </div>
        ))}
      </div>
    </article>
  );
}
