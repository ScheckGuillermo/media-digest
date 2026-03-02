import { MediaStatus } from '@/types/media';

const STATUS_CONFIG: Record<MediaStatus, { label: string; className: string }> = {
  [MediaStatus.PENDING]: {
    label: 'Pending',
    className: 'bg-status-pending/20 text-status-pending',
  },
  [MediaStatus.UPLOADING]: {
    label: 'Uploading',
    className: 'bg-status-transcribing/20 text-status-transcribing',
  },
  [MediaStatus.TRANSCRIBING]: {
    label: 'Transcribing',
    className: 'bg-status-transcribing/20 text-status-transcribing',
  },
  [MediaStatus.SUMMARIZING]: {
    label: 'Summarizing',
    className: 'bg-status-summarizing/20 text-status-summarizing',
  },
  [MediaStatus.COMPLETED]: {
    label: 'Completed',
    className: 'bg-status-completed/20 text-status-completed',
  },
  [MediaStatus.FAILED]: {
    label: 'Failed',
    className: 'bg-status-failed/20 text-status-failed',
  },
};

interface StatusBadgeProps {
  status: MediaStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}
