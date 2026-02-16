import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { StorageService } from '../storage/storage.service';
import { MediaUploadedEvent } from './events/media-uploaded.event';

describe('MediaController', () => {
  let controller: MediaController;
  let mediaService: Record<string, jest.Mock>;
  let storageService: Record<string, jest.Mock>;
  let eventEmitter: Record<string, jest.Mock>;

  beforeEach(async () => {
    mediaService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
    };

    storageService = {
      upload: jest.fn(),
    };

    eventEmitter = {
      emit: jest.fn(),
    };

    const configService = {
      get: jest.fn((key: string) => {
        if (key === 'upload.maxFileSize') return 104857600;
        if (key === 'upload.allowedMimeTypes')
          return ['audio/mpeg', 'audio/wav'];
      }),
    };

    const module = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [
        { provide: MediaService, useValue: mediaService },
        { provide: StorageService, useValue: storageService },
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    controller = module.get(MediaController);
  });

  it('create() should upload file and delegate to service', async () => {
    const file = {
      originalname: 'recording.mp3',
      mimetype: 'audio/mpeg',
      size: 1024,
      buffer: Buffer.from('audio-data'),
    } as Express.Multer.File;

    storageService.upload.mockResolvedValue('uploads/abc123-recording.mp3');
    mediaService.create.mockResolvedValue({ id: '1' });

    const result = await controller.create(file);

    expect(storageService.upload).toHaveBeenCalledWith(
      file.buffer,
      file.originalname,
    );
    expect(mediaService.create).toHaveBeenCalledWith({
      filename: 'abc123-recording.mp3',
      originalName: 'recording.mp3',
      mimeType: 'audio/mpeg',
      size: 1024,
      storagePath: 'uploads/abc123-recording.mp3',
    });
    expect(result).toEqual({ id: '1' });
  });

  it('create() should emit media.uploaded event after creation', async () => {
    const file = {
      originalname: 'recording.mp3',
      mimetype: 'audio/mpeg',
      size: 1024,
      buffer: Buffer.from('audio-data'),
    } as Express.Multer.File;

    storageService.upload.mockResolvedValue('uploads/abc123-recording.mp3');
    mediaService.create.mockResolvedValue({ id: 'media-1' });

    await controller.create(file);

    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'media.uploaded',
      expect.any(MediaUploadedEvent),
    );
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'media.uploaded',
      expect.objectContaining({ mediaId: 'media-1' }),
    );
  });

  it('findAll() should parse string params to integers', async () => {
    mediaService.findAll.mockResolvedValue({ data: [], total: 0 });

    await controller.findAll('10', '5', 'PENDING');

    expect(mediaService.findAll).toHaveBeenCalledWith({
      skip: 10,
      take: 5,
      status: 'PENDING',
    });
  });

  it('findOne() should return media when it exists', async () => {
    const media = { id: '1', filename: 'a.mp3' };
    mediaService.findOne.mockResolvedValue(media);

    const result = await controller.findOne('1');

    expect(result).toEqual(media);
  });

  it('findOne() should throw NotFoundException when media is null', async () => {
    mediaService.findOne.mockResolvedValue(null);

    await expect(controller.findOne('999')).rejects.toThrow(NotFoundException);
  });

  it('remove() should return { deleted: true }', async () => {
    mediaService.remove.mockResolvedValue(undefined);

    const result = await controller.remove('1');

    expect(result).toEqual({ deleted: true });
  });
});
