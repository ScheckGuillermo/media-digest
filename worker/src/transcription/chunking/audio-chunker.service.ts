import { Injectable, Logger } from '@nestjs/common';
import ffmpeg = require('fluent-ffmpeg');
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { randomUUID } from 'crypto';

export interface ChunkInfo {
  path: string;
  startTime: number;
  duration: number;
}

interface ProbeResult {
  durationSec: number;
  bitrate: number;
}

const SAFETY_MARGIN = 0.8;

@Injectable()
export class AudioChunkerService {
  private readonly logger = new Logger(AudioChunkerService.name);

  async split(
    filePath: string,
    maxChunkBytes: number,
    _mimeType: string,
  ): Promise<ChunkInfo[]> {
    const probe = await this.probeFile(filePath);

    const chunkDuration = this.calculateChunkDuration(
      probe.bitrate,
      maxChunkBytes,
    );

    const numChunks = Math.ceil(probe.durationSec / chunkDuration);
    this.logger.log(
      `Splitting ${filePath} (${probe.durationSec.toFixed(1)}s, ${probe.bitrate} bps) into ${numChunks} chunks of ~${chunkDuration.toFixed(1)}s`,
    );

    const prefix = randomUUID();
    const chunks: ChunkInfo[] = [];

    for (let i = 0; i < numChunks; i++) {
      const startTime = i * chunkDuration;
      const duration = Math.min(chunkDuration, probe.durationSec - startTime);
      const chunkPath = path.join(os.tmpdir(), `${prefix}-chunk-${i}.ogg`);

      await this.extractChunk(filePath, chunkPath, startTime, duration);
      chunks.push({ path: chunkPath, startTime, duration });
    }

    return chunks;
  }

  async cleanup(chunks: ChunkInfo[]): Promise<void> {
    await Promise.all(
      chunks.map((chunk) =>
        fs.unlink(chunk.path).catch((err) => {
          if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
            this.logger.warn(`Failed to delete temp chunk ${chunk.path}: ${err.message}`);
          }
        }),
      ),
    );
  }

  private probeFile(filePath: string): Promise<ProbeResult> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          reject(new Error(`ffprobe failed for ${filePath}: ${err.message}`));
          return;
        }

        const durationSec = metadata.format.duration;
        const bitrate = metadata.format.bit_rate;

        if (!durationSec || !bitrate) {
          reject(
            new Error(
              `Could not determine duration or bitrate for ${filePath}`,
            ),
          );
          return;
        }

        resolve({ durationSec, bitrate });
      });
    });
  }

  calculateChunkDuration(bitrate: number, maxChunkBytes: number): number {
    const maxChunkBits = maxChunkBytes * 8;
    return (maxChunkBits / bitrate) * SAFETY_MARGIN;
  }

  private extractChunk(
    inputPath: string,
    outputPath: string,
    startTime: number,
    duration: number,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime(startTime)
        .setDuration(duration)
        .noVideo()
        .audioCodec('libvorbis')
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', (err: Error) =>
          reject(
            new Error(
              `ffmpeg chunk extraction failed: ${err.message}`,
            ),
          ),
        )
        .run();
    });
  }
}
