"use client";

import type { Progress } from "@/lib/types";
import { useTheme } from "@/hooks/useTheme";

type HeaderProps = {
  progress: Progress;
  onNewCategory: () => void;
  onImport: () => void;
  onExport: () => void;
};

export function Header({
  progress,
  onNewCategory,
  onImport,
  onExport,
}: HeaderProps) {
  const { isDark, toggleTheme } = useTheme();
  const themeLabel = isDark ? "Ativar modo claro" : "Ativar modo escuro";

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3 sm:items-center">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-lg font-bold text-white shadow-md"
            style={{ boxShadow: "0 4px 14px var(--shadow-accent)" }}
          >
            ✓
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-fg">
              Checklist
            </h1>
            <p className="text-sm text-fg-muted">
              Progresso geral: {progress.completed}/{progress.total} —{" "}
              {progress.percent}%
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            title={themeLabel}
            aria-label={themeLabel}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-fg-muted transition hover:bg-surface-muted hover:text-fg"
          >
            {isDark ? (
              <SunIcon />
            ) : (
              <MoonIcon />
            )}
          </button>
          <button
            type="button"
            onClick={onNewCategory}
            className="rounded-xl bg-accent px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-accent-hover"
          >
            + Nova categoria
          </button>
          <button
            type="button"
            onClick={onImport}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-fg transition hover:bg-surface-muted"
          >
            Importar CSV
          </button>
          <button
            type="button"
            onClick={onExport}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-fg transition hover:bg-surface-muted"
          >
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">
        <div className="h-1.5 overflow-hidden rounded-full bg-progress-track">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </div>
    </header>
  );
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3a7 7 0 0 0 11.5 11.5z" />
    </svg>
  );
}
