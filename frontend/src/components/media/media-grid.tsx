import type { Media } from '@/types/media';
import { MediaCard } from '@/components/media/media-card';

interface MediaGridProps {
  items: Media[];
  onDelete: (id: string) => void;
}

export function MediaGrid({ items, onDelete }: MediaGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((media, i) => (
        <MediaCard
          key={media.id}
          media={media}
          onDelete={onDelete}
          style={{ animationDelay: `${i * 50}ms` }}
        />
      ))}
    </div>
  );
}
