interface ActionItemsListProps {
  items: string[];
}

export function ActionItemsList({ items }: ActionItemsListProps) {
  if (items.length === 0) return null;

  return (
    <div className="rounded-lg border border-surface-600 bg-surface-800 p-5">
      <h2 className="mb-4 font-serif text-lg text-surface-50">Action Items</h2>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li
            key={i}
            className="flex items-start gap-3 animate-slide-up"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-surface-500 text-xs text-surface-400">
              {i + 1}
            </span>
            <span className="text-sm text-surface-200">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
