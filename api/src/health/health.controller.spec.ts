import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { HealthController } from './health.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('HealthController', () => {
  let controller: HealthController;
  let prisma: { $queryRaw: jest.Mock };
  let config: { get: jest.Mock };
  let res: { status: jest.Mock<void, [number]> };

  beforeEach(() => {
    prisma = { $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]) };
    config = { get: jest.fn().mockReturnValue('0.1.0') };
    res = { status: jest.fn() };
    controller = new HealthController(
      prisma as unknown as PrismaService,
      config as unknown as ConfigService,
    );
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

  it('should include uptime as a positive number', async () => {
    const result = await controller.check(res as unknown as Response);

    expect(typeof result.uptime).toBe('number');
    expect(result.uptime).toBeGreaterThan(0);
  });

  it('should include version from ConfigService', async () => {
    const result = await controller.check(res as unknown as Response);

    expect(result.version).toBe('0.1.0');
    expect(config.get).toHaveBeenCalledWith('version');
  });

  it('should include uptime and version when DB is down', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connection refused'));

    const result = await controller.check(res as unknown as Response);

    expect(typeof result.uptime).toBe('number');
    expect(result.uptime).toBeGreaterThan(0);
    expect(result.version).toBe('0.1.0');
  });
});
