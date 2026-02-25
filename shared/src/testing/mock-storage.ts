export function createMockStorageService() {
  return {
    upload: jest.fn(),
    download: jest.fn(),
    delete: jest.fn(),
    getFilePath: jest.fn(),
  };
}

export type MockStorageService = ReturnType<typeof createMockStorageService>;
