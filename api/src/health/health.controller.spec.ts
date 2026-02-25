import { HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { HealthController } from './health.controller';
import {
  PrismaService,
  createMockPrismaService,
  MockPrismaService,
  createMockConfigService,
} from '@mediadigest/shared';

describe('HealthController', () => {
  let controller: HealthController;
  let prisma: MockPrismaService;
  let res: { status: jest.Mock<void, [number]> };

  beforeEach(() => {
    prisma = createMockPrismaService();
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    const config = createMockConfigService({ version: '0.1.0' });
    res = { status: jest.fn() };
    controller = new HealthController(
      prisma as unknown as PrismaService,
      config,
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
  });

  it('should include uptime and version when DB is down', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connection refused'));

    const result = await controller.check(res as unknown as Response);

    expect(typeof result.uptime).toBe('number');
    expect(result.uptime).toBeGreaterThan(0);
    expect(result.version).toBe('0.1.0');
  });
});
