import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  NotFoundException,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MediaService } from './media.service';
import { StorageService } from '@mediadigest/shared';
import { ProcessingService } from '../processing/processing.service';
import { FileValidationPipe } from './pipes/file-validation.pipe';
import { CreateMediaInput } from './dto/create-media.input';
import { UploadMediaDto } from './dto/upload-media.dto';
import * as path from 'path';

@Controller('media')
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly storageService: StorageService,
    private readonly processingService: ProcessingService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async create(
    @UploadedFile(FileValidationPipe) file: Express.Multer.File,
    @Body() dto: UploadMediaDto,
  ) {
    const storagePath = await this.storageService.upload(
      file.buffer,
      file.originalname,
    );

    const input: CreateMediaInput = {
      filename: path.basename(storagePath),
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      storagePath,
      transcriptionModel: dto.transcriptionModel,
      summarizationModel: dto.summarizationModel,
    };

    const media = await this.mediaService.create(input);
    await this.processingService.process(media.id);
    return media;
  }

  @Get()
  async findAll(
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('status') status?: string,
  ) {
    return this.mediaService.findAll({
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
      status,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const media = await this.mediaService.findOne(id);
    if (!media) {
      throw new NotFoundException(`Media ${id} not found`);
    }
    return media;
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.mediaService.remove(id);
    return { deleted: true };
  }
}
