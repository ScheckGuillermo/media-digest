export function createMockMulterFile(
  overrides: Partial<Express.Multer.File> = {},
): Express.Multer.File {
  return {
    fieldname: 'file',
    originalname: 'test.mp3',
    encoding: '7bit',
    mimetype: 'audio/mpeg',
    size: 512,
    buffer: Buffer.from('test'),
    destination: '',
    filename: '',
    path: '',
    stream: undefined as any,
    ...overrides,
  } as Express.Multer.File;
}
