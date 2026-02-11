import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { CreateMediaDto } from './dto/create-media.dto';

describe('MediaController', () => {
  let controller: MediaController;
  let service: Record<string, jest.Mock>;

  beforeEach(async () => {
    service = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
    };

    const module = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [{ provide: MediaService, useValue: service }],
    }).compile();

    controller = module.get(MediaController);
  });

  it('create() should delegate to service', async () => {
    const dto = { filename: 'a.mp3', originalName: 'a.mp3', mimeType: 'audio/mpeg', size: 100 };
    service.create.mockResolvedValue({ id: '1', ...dto });

    const result = await controller.create(dto as CreateMediaDto);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual({ id: '1', ...dto });
  });

  it('findAll() should parse string params to integers', async () => {
    service.findAll.mockResolvedValue({ data: [], total: 0 });

    await controller.findAll('10', '5', 'PENDING');

    expect(service.findAll).toHaveBeenCalledWith({
      skip: 10,
      take: 5,
      status: 'PENDING',
    });
  });

  it('findOne() should return media when it exists', async () => {
    const media = { id: '1', filename: 'a.mp3' };
    service.findOne.mockResolvedValue(media);

    const result = await controller.findOne('1');

    expect(result).toEqual(media);
  });

  it('findOne() should throw NotFoundException when media is null', async () => {
    service.findOne.mockResolvedValue(null);

    await expect(controller.findOne('999')).rejects.toThrow(NotFoundException);
  });

  it('remove() should return { deleted: true }', async () => {
    service.remove.mockResolvedValue(undefined);

    const result = await controller.remove('1');

    expect(result).toEqual({ deleted: true });
  });
});
