import { Test } from '@nestjs/testing';
import { MediaService } from './media.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateMediaInput } from './dto/create-media.input';
import { NotFoundException } from '@nestjs/common';

describe('MediaService', () => {
  let service: MediaService;
  let prisma: { media: Record<string, jest.Mock> };
  let storage: { delete: jest.Mock };

  beforeEach(async () => {
    prisma = {
      media: {
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
      },
    };

    storage = {
      delete: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        MediaService,
        { provide: PrismaService, useValue: prisma },
        { provide: StorageService, useValue: storage },
      ],
    }).compile();

    service = module.get(MediaService);
  });

  describe('create', () => {
    it('should pass input to prisma.media.create', async () => {
      const input: CreateMediaInput = {
        filename: 'abc123-test.mp3',
        originalName: 'test.mp3',
        mimeType: 'audio/mpeg',
        size: 1024,
        storagePath: 'uploads/abc123-test.mp3',
      };
      const expected = { id: '1', ...input };
      prisma.media.create.mockResolvedValue(expected);

      const result = await service.create(input);

      expect(prisma.media.create).toHaveBeenCalledWith({ data: input });
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    beforeEach(() => {
      prisma.media.findMany.mockResolvedValue([]);
      prisma.media.count.mockResolvedValue(0);
    });

    it('should use defaults (skip:0, take:20) when no params', async () => {
      await service.findAll({});

      expect(prisma.media.findMany).toHaveBeenCalledWith({
        where: {},
        skip: 0,
        take: 20,
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should respect custom skip and take', async () => {
      await service.findAll({ skip: 10, take: 5 });

      expect(prisma.media.findMany).toHaveBeenCalledWith({
        where: {},
        skip: 10,
        take: 5,
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should filter by status when provided', async () => {
      await service.findAll({ status: 'PENDING' });

      expect(prisma.media.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { status: 'PENDING' } }),
      );
      expect(prisma.media.count).toHaveBeenCalledWith({
        where: { status: 'PENDING' },
      });
    });

    it('should return { data, total }', async () => {
      prisma.media.findMany.mockResolvedValue([{ id: '1' }]);
      prisma.media.count.mockResolvedValue(1);

      const result = await service.findAll({});

      expect(result).toEqual({ data: [{ id: '1' }], total: 1 });
    });
  });

  describe('findOne', () => {
    it('should include transcription and summary', async () => {
      prisma.media.findUnique.mockResolvedValue({ id: '1' });

      await service.findOne('1');

      expect(prisma.media.findUnique).toHaveBeenCalledWith({
        where: { id: '1' },
        include: { transcription: true, summary: true },
      });
    });
  });

  describe('remove', () => {
    it('should call delete with the correct id', async () => {
      prisma.media.findUnique.mockResolvedValue({ id: '1', storagePath: null });
      prisma.media.delete.mockResolvedValue({});

      await service.remove('1');

      expect(prisma.media.delete).toHaveBeenCalledWith({ where: { id: '1' } });
    });

    it('should throw NotFoundException if media does not exist', async () => {
      prisma.media.findUnique.mockResolvedValue(null);

      await expect(service.remove('1')).rejects.toThrow(NotFoundException);
      expect(prisma.media.delete).not.toHaveBeenCalled();
      expect(storage.delete).not.toHaveBeenCalled();
    });

    it('should delete the physical file if storagePath exists', async () => {
      prisma.media.findUnique.mockResolvedValue({
        id: '1',
        storagePath: 'uploads/file.mp3',
      });
      prisma.media.delete.mockResolvedValue({});
      storage.delete.mockResolvedValue(undefined);

      await service.remove('1');

      expect(storage.delete).toHaveBeenCalledWith('uploads/file.mp3');
    });

    it('should not call storage.delete if storagePath is null', async () => {
      prisma.media.findUnique.mockResolvedValue({
        id: '1',
        storagePath: null,
      });
      prisma.media.delete.mockResolvedValue({});

      await service.remove('1');

      expect(storage.delete).not.toHaveBeenCalled();
    });

    it('should log warning and continue if file deletion fails', async () => {
      prisma.media.findUnique.mockResolvedValue({
        id: '1',
        storagePath: 'uploads/file.mp3',
      });
      prisma.media.delete.mockResolvedValue({});
      storage.delete.mockRejectedValue(new Error('File not found'));

      const loggerSpy = jest.spyOn(service['logger'], 'warn');

      await service.remove('1');

      expect(storage.delete).toHaveBeenCalledWith('uploads/file.mp3');
      expect(loggerSpy).toHaveBeenCalledWith(
        'Failed to delete file at uploads/file.mp3: File not found',
      );
      expect(prisma.media.delete).toHaveBeenCalled();
    });

    it('should delete file before database record', async () => {
      const callOrder: string[] = [];
      prisma.media.findUnique.mockResolvedValue({
        id: '1',
        storagePath: 'uploads/file.mp3',
      });
      storage.delete.mockImplementation(async () => {
        callOrder.push('storage');
      });
      prisma.media.delete.mockImplementation(async () => {
        callOrder.push('db');
        return {};
      });

      await service.remove('1');

      expect(callOrder).toEqual(['storage', 'db']);
    });
  });
});
