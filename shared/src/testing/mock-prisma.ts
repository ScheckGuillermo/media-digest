export function createMockPrismaService() {
  return {
    $queryRaw: jest.fn(),
    media: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn().mockResolvedValue({}),
      delete: jest.fn(),
    },
    transcription: {
      upsert: jest.fn().mockResolvedValue({}),
    },
    summary: {
      upsert: jest.fn().mockResolvedValue({}),
    },
  };
}

export type MockPrismaService = ReturnType<typeof createMockPrismaService>;
