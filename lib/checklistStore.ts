import { loadState, saveState } from "./storage";
import type { ChecklistState } from "./types";

const EMPTY_STATE: ChecklistState = { version: 2, categories: [] };

let cached: ChecklistState | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function getChecklistSnapshot(): ChecklistState {
  if (typeof window === "undefined") {
    return EMPTY_STATE;
  }

  if (!cached) {
    cached = loadState();
  }

  return cached;
}

export function getServerChecklistSnapshot(): ChecklistState {
  return EMPTY_STATE;
}

export function subscribeChecklist(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function commitChecklistState(next: ChecklistState): void {
  cached = next;
  saveState(next);
  emit();
}
