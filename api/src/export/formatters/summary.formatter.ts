import { Media, Summary } from '@prisma/client';

type MediaWithSummary = Media & { summary: Summary };

export function formatSummaryMarkdown(media: MediaWithSummary): string {
  const { summary } = media;
  const lines: string[] = [];

  lines.push(`# ${media.originalName} — Summary`);
  lines.push('');

  lines.push('| Field | Value |');
  lines.push('|-------|-------|');
  lines.push(`| Type | ${summary.type} |`);
  lines.push(`| Provider | ${summary.provider} |`);
  lines.push(`| Model | ${media.summarizationModel ?? 'Unknown'} |`);
  lines.push(
    `| Prompt Version | ${summary.promptVersion ?? 'Unknown'} |`,
  );
  lines.push(`| Date | ${summary.createdAt.toISOString().split('T')[0]} |`);
  lines.push('');

  lines.push('## Summary');
  lines.push('');
  lines.push(summary.text);

  const keyPoints = summary.keyPoints as string[] | null;
  if (keyPoints && keyPoints.length > 0) {
    lines.push('');
    lines.push('## Key Points');
    lines.push('');
    for (const point of keyPoints) {
      lines.push(`- ${point}`);
    }
  }

  const actionItems = summary.actionItems as string[] | null;
  if (actionItems && actionItems.length > 0) {
    lines.push('');
    lines.push('## Action Items');
    lines.push('');
    for (const item of actionItems) {
      lines.push(`- [ ] ${item}`);
    }
  }

  lines.push('');
  return lines.join('\n');
}
