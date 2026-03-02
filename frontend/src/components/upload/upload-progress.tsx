interface UploadProgressProps {
  percent: number;
}

export function UploadProgress({ percent }: UploadProgressProps) {
  return (
    <div className="animate-fade-in">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-surface-300">Uploading...</span>
        <span className="font-mono text-surface-200">{percent}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-700">
        <div
          className="h-full rounded-full bg-accent-400 transition-[width] duration-300 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
