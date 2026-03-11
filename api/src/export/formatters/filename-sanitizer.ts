const UNSAFE_CHARS = /[<>:"/\\|?*\x00-\x1f]/g;

export function sanitizeFilename(name: string): string {
  return name.replace(UNSAFE_CHARS, '').trim() || 'export';
}
