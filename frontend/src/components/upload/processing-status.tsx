import { Link } from 'react-router';
import { useMediaDetail } from '@/hooks/use-media-detail';
import { MediaStatus } from '@/types/media';

interface ProcessingStatusProps {
  mediaId: string;
}

const STEPS = [
  { key: 'upload', label: 'Uploaded' },
  { key: 'transcribing', label: 'Transcribing' },
  { key: 'summarizing', label: 'Summarizing' },
  { key: 'done', label: 'Done' },
] as const;

function getActiveStep(status: MediaStatus): number {
  switch (status) {
    case MediaStatus.PENDING:
    case MediaStatus.UPLOADING:
      return 0;
    case MediaStatus.TRANSCRIBING:
      return 1;
    case MediaStatus.SUMMARIZING:
      return 2;
    case MediaStatus.COMPLETED:
      return 3;
    case MediaStatus.FAILED:
      return -1;
  }
}

export function ProcessingStatus({ mediaId }: ProcessingStatusProps) {
  const { data: media, isLoading } = useMediaDetail(mediaId);

  if (isLoading || !media) {
    return (
      <div className="animate-fade-in text-center text-sm text-surface-300">
        Checking status...
      </div>
    );
  }

  if (media.status === MediaStatus.FAILED) {
    return (
      <div className="animate-fade-in rounded-lg border border-status-failed/20 bg-status-failed/5 p-4 text-center">
        <p className="text-sm font-medium text-status-failed">Processing failed</p>
        {media.errorMessage && (
          <p className="mt-1 text-xs text-surface-400">{media.errorMessage}</p>
        )}
      </div>
    );
  }

  const activeStep = getActiveStep(media.status);
  const isComplete = media.status === MediaStatus.COMPLETED;

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between">
        {STEPS.map((step, i) => (
          <div key={step.key} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-medium transition-colors ${
                  i < activeStep
                    ? 'border-status-completed bg-status-completed text-white'
                    : i === activeStep
                      ? 'border-accent-400 bg-accent-400/10 text-accent-400'
                      : 'border-surface-600 text-surface-400'
                }`}
              >
                {i < activeStep ? '\u2713' : i + 1}
              </div>
              <span
                className={`mt-1.5 text-xs ${
                  i <= activeStep ? 'text-surface-200' : 'text-surface-400'
                }`}
              >
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`mx-2 h-0.5 w-8 sm:w-16 ${
                  i < activeStep ? 'bg-status-completed' : 'bg-surface-600'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {isComplete && (
        <div className="mt-6 flex justify-center gap-3 animate-fade-in">
          <Link
            to={`/media/${mediaId}/transcription`}
            className="rounded-md bg-surface-700 px-4 py-2 text-sm font-medium text-surface-100 transition-colors hover:bg-surface-600"
          >
            View Transcription
          </Link>
          <Link
            to={`/media/${mediaId}/summary`}
            className="rounded-md bg-accent-500 px-4 py-2 text-sm font-medium text-surface-900 transition-colors hover:bg-accent-400"
          >
            View Summary
          </Link>
        </div>
      )}
    </div>
  );
}
