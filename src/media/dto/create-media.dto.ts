import { IsString, IsInt, IsOptional } from 'class-validator';

export class CreateMediaDto {
  @IsString()
  filename!: string;

  @IsString()
  originalName!: string;

  @IsString()
  mimeType!: string;

  @IsInt()
  size!: number;

  @IsOptional()
  @IsString()
  storagePath?: string;
}
