import { useState, useRef, useCallback } from 'react';
import { MAX_FILE_SIZE, ALLOWED_MIME_TYPES } from '@/types/media';
import { formatFileSize } from '@/lib/format';

interface DropZoneProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

function getMimeIcon(mimeType: string): string {
  if (mimeType.startsWith('video/')) return '\u{1F3AC}';
  return '\u{1F3B5}';
}

function validateFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])) {
    return `Unsupported file type: ${file.type || 'unknown'}. Accepted: ${ALLOWED_MIME_TYPES.join(', ')}`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `File too large (${formatFileSize(file.size)}). Maximum: ${formatFileSize(MAX_FILE_SIZE)}`;
  }
  return null;
}

export function DropZone({ onFileSelect, disabled }: DropZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      setError(null);
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        setSelectedFile(null);
        return;
      }
      setSelectedFile(file);
      onFileSelect(file);
    },
    [onFileSelect],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-16 text-center transition-all ${
          disabled
            ? 'pointer-events-none border-surface-600 opacity-50'
            : dragOver
              ? 'border-accent-400 bg-accent-400/5'
              : 'border-surface-500 hover:border-surface-400 hover:bg-surface-800/50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_MIME_TYPES.join(',')}
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled}
        />
        {selectedFile ? (
          <div className="animate-fade-in">
            <div className="mb-2 text-4xl">{getMimeIcon(selectedFile.type)}</div>
            <p className="text-sm font-medium text-surface-50">
              {selectedFile.name}
            </p>
            <p className="mt-1 text-xs text-surface-400">
              {selectedFile.type} &middot; {formatFileSize(selectedFile.size)}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-3 text-4xl text-surface-400">&uarr;</div>
            <p className="text-sm text-surface-200">
              Drop your audio or video file here, or{' '}
              <span className="font-medium text-accent-400">browse</span>
            </p>
            <p className="mt-2 text-xs text-surface-400">
              MP3, WAV, OGG, MP4, WebM &middot; Max {formatFileSize(MAX_FILE_SIZE)}
            </p>
          </>
        )}
      </div>
      {error && (
        <p className="mt-2 text-sm text-status-failed">{error}</p>
      )}
    </div>
  );
}
