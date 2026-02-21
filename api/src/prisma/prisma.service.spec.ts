import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  let service: PrismaService;

  beforeEach(() => {
    service = new PrismaService();
    service.$connect = jest.fn();
    service.$disconnect = jest.fn();
  });

  it('onModuleInit() should call $connect', async () => {
    await service.onModuleInit();

    expect(service.$connect).toHaveBeenCalled();
  });

  it('onModuleDestroy() should call $disconnect', async () => {
    await service.onModuleDestroy();

    expect(service.$disconnect).toHaveBeenCalled();
  });
});
