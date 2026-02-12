import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { Media } from '@prisma/client';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async create(dto: CreateMediaDto): Promise<Media> {
    // TODO: implement create with file upload
    return this.prisma.media.create({ data: dto });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    status?: string;
  }): Promise<{ data: Media[]; total: number }> {
    const where = params.status ? { status: params.status as never } : {};
    const [data, total] = await Promise.all([
      this.prisma.media.findMany({
        where,
        skip: params.skip ?? 0,
        take: params.take ?? 20,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.media.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: string) {
    return this.prisma.media.findUnique({
      where: { id },
      include: { transcription: true, summary: true },
    });
  }

  async remove(id: string): Promise<void> {
    const media = await this.prisma.media.findUnique({ where: { id } });

    if (!media) {
      throw new NotFoundException(`Media ${id} not found`);
    }

    if (media.storagePath) {
      try {
        await this.storage.delete(media.storagePath);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Failed to delete file at ${media.storagePath}: ${errorMessage}`,
        );
      }
    }

    await this.prisma.media.delete({ where: { id } });
  }
}
