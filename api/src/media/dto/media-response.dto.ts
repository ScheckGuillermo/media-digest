export class MediaResponseDto {
  id!: string;
  filename!: string;
  originalName!: string;
  mimeType!: string;
  size!: number;
  status!: string;
  storagePath!: string | null;
  createdAt!: Date;
  updatedAt!: Date;
  errorMessage!: string | null;
  transcription?: {
    id: string;
    text: string;
    language: string | null;
    duration: number | null;
  } | null;
  summary?: {
    id: string;
    text: string;
    type: string;
    actionItems: unknown;
    keyPoints: unknown;
  } | null;
}
