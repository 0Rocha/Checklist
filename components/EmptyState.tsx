"use client";

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-surface/70 px-6 py-16 text-center shadow-sm">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-muted text-2xl text-accent-fg">
        ✓
      </div>
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-fg-muted">{description}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-6 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-accent-hover"
      >
        {actionLabel}
      </button>
    </div>
  );
}
