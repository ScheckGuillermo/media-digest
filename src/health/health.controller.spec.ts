import { HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { HealthController } from './health.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('HealthController', () => {
  let controller: HealthController;
  let prisma: { $queryRaw: jest.Mock };
  let res: { status: jest.Mock<void, [number]> };

  beforeEach(() => {
    prisma = { $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]) };
    res = { status: jest.fn() };
    controller = new HealthController(prisma as unknown as PrismaService);
  });

  it('should return { status: "ok", db: "ok" } when DB is healthy', async () => {
    const result = await controller.check(res as unknown as Response);

    expect(result.status).toBe('ok');
    expect(result.db).toBe('ok');
    expect(prisma.$queryRaw).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should return { status: "error", db: "error" } with 503 when DB is down', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connection refused'));

    const result = await controller.check(res as unknown as Response);

    expect(result.status).toBe('error');
    expect(result.db).toBe('error');
    expect(prisma.$queryRaw).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
  });

  it('should return a valid ISO timestamp', async () => {
    const result = await controller.check(res as unknown as Response);

    expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
  });
});
