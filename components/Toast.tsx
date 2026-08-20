"use client";

import { useEffect } from "react";

export type ToastMessage = {
  id: string;
  type: "success" | "error" | "info";
  text: string;
};

type ToastProps = {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
};

export function ToastViewport({ toasts, onDismiss }: ToastProps) {
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(100%-2rem,22rem)] flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), 3200);
    return () => window.clearTimeout(timer);
  }, [onDismiss, toast.id]);

  const colors =
    toast.type === "success"
      ? "border-success-border bg-success-muted text-success-fg"
      : toast.type === "error"
        ? "border-danger-border bg-danger-muted text-danger-fg"
        : "border-info-border bg-info-bg text-info-fg";

  return (
    <div
      className={`pointer-events-auto animate-slide-up rounded-xl border px-4 py-3 text-sm shadow-lg ${colors}`}
      role="status"
    >
      {toast.text}
    </div>
  );
}
