import { TRANSCRIPTION_MODELS, SUMMARIZATION_MODELS } from '@/types/media';

interface ModelSelectorProps {
  transcriptionModel: string;
  summarizationModel: string;
  onTranscriptionModelChange: (value: string) => void;
  onSummarizationModelChange: (value: string) => void;
  disabled?: boolean;
}

const selectClass =
  'w-full rounded-md border border-surface-600 bg-surface-800 px-3 py-2 text-sm text-surface-100 transition-colors hover:border-surface-500 disabled:opacity-50';

export function ModelSelector({
  transcriptionModel,
  summarizationModel,
  onTranscriptionModelChange,
  onSummarizationModelChange,
  disabled,
}: ModelSelectorProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-surface-300">
          Transcription model
        </label>
        <select
          value={transcriptionModel}
          onChange={(e) => onTranscriptionModelChange(e.target.value)}
          disabled={disabled}
          className={selectClass}
        >
          <option value="">Server default</option>
          {TRANSCRIPTION_MODELS.map((model) => (
            <option key={model} value={model}>
              {model}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium text-surface-300">
          Summarization model
        </label>
        <select
          value={summarizationModel}
          onChange={(e) => onSummarizationModelChange(e.target.value)}
          disabled={disabled}
          className={selectClass}
        >
          <option value="">Server default</option>
          {SUMMARIZATION_MODELS.map((model) => (
            <option key={model} value={model}>
              {model}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
