import { useState, useCallback } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { DropZone } from '@/components/upload/drop-zone';
import { ModelSelector } from '@/components/upload/model-selector';
import { UploadProgress } from '@/components/upload/upload-progress';
import { ProcessingStatus } from '@/components/upload/processing-status';
import { useUploadMedia } from '@/hooks/use-upload-media';

type Phase = 'idle' | 'uploading' | 'processing';

export default function UploadPage() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [transcriptionModel, setTranscriptionModel] = useState('');
  const [summarizationModel, setSummarizationModel] = useState('');
  const upload = useUploadMedia();

  const handleFileSelect = useCallback((file: File) => {
    setSelectedFile(file);
  }, []);

  const handleUpload = useCallback(async () => {
    if (!selectedFile) return;

    setPhase('uploading');
    try {
      await upload.mutateAsync({
        file: selectedFile,
        transcriptionModel: transcriptionModel || undefined,
        summarizationModel: summarizationModel || undefined,
      });
      setPhase('processing');
    } catch {
      setPhase('idle');
    }
  }, [selectedFile, transcriptionModel, summarizationModel, upload]);

  const handleReset = useCallback(() => {
    setPhase('idle');
    setSelectedFile(null);
    setTranscriptionModel('');
    setSummarizationModel('');
    upload.reset();
  }, [upload]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Upload Media"
        subtitle="Transcribe and summarize your audio and video files"
      />

      {phase === 'idle' && (
        <div className="space-y-6">
          <DropZone onFileSelect={handleFileSelect} />
          <ModelSelector
            transcriptionModel={transcriptionModel}
            summarizationModel={summarizationModel}
            onTranscriptionModelChange={setTranscriptionModel}
            onSummarizationModelChange={setSummarizationModel}
          />
          <div className="flex justify-end">
            <button
              onClick={handleUpload}
              disabled={!selectedFile}
              className="rounded-md bg-accent-500 px-6 py-2.5 text-sm font-medium text-surface-900 transition-colors hover:bg-accent-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Upload &amp; Process
            </button>
          </div>
          {upload.isError && (
            <p className="text-sm text-status-failed">
              {upload.error?.message || 'Upload failed'}
            </p>
          )}
        </div>
      )}

      {phase === 'uploading' && (
        <div className="space-y-6">
          <UploadProgress percent={upload.progress} />
        </div>
      )}

      {phase === 'processing' && upload.data && (
        <div className="space-y-6">
          <ProcessingStatus mediaId={upload.data.id} />
          <div className="flex justify-center">
            <button
              onClick={handleReset}
              className="rounded-md bg-surface-700 px-4 py-2 text-sm font-medium text-surface-100 transition-colors hover:bg-surface-600"
            >
              Upload another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
