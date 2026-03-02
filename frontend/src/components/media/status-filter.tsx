import { MediaStatus } from '@/types/media';

const FILTERS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: MediaStatus.PENDING },
  { label: 'Transcribing', value: MediaStatus.TRANSCRIBING },
  { label: 'Summarizing', value: MediaStatus.SUMMARIZING },
  { label: 'Completed', value: MediaStatus.COMPLETED },
  { label: 'Failed', value: MediaStatus.FAILED },
] as const;

interface StatusFilterProps {
  value: string;
  onChange: (status: string) => void;
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((filter) => (
        <button
          key={filter.value}
          onClick={() => onChange(filter.value)}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            value === filter.value
              ? 'bg-accent-500 text-surface-900'
              : 'bg-surface-700 text-surface-300 hover:bg-surface-600 hover:text-surface-100'
          }`}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
