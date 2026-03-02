interface KeyPointsPanelProps {
  points: string[];
}

export function KeyPointsPanel({ points }: KeyPointsPanelProps) {
  if (points.length === 0) return null;

  return (
    <div className="rounded-lg border border-surface-600 bg-surface-800 p-5">
      <h2 className="mb-4 font-serif text-lg text-surface-50">Key Points</h2>
      <div className="space-y-3">
        {points.map((point, i) => (
          <blockquote
            key={i}
            className="animate-slide-up border-l-2 border-accent-500 pl-4 font-serif italic text-surface-200"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            {point}
          </blockquote>
        ))}
      </div>
    </div>
  );
}
