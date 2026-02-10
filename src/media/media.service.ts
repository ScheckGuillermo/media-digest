import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { Media } from '@prisma/client';

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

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
    // TODO: also delete stored file via StorageService
    await this.prisma.media.delete({ where: { id } });
  }
}
