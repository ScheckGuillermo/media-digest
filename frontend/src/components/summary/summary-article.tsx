import Markdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

interface SummaryArticleProps {
  text: string;
}

export function SummaryArticle({ text }: SummaryArticleProps) {
  return (
    <article className="prose-editorial">
      <Markdown
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
        remarkPlugins={[remarkGfm]}
      >
        {text}
      </Markdown>
    </article>
  );
}
