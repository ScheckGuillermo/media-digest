export function createMockQueue() {
  return { add: jest.fn() };
}

export type MockQueue = ReturnType<typeof createMockQueue>;
