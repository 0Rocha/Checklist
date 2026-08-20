import { createSeedState, migrateCategories } from "./seed";
import type { ChecklistState, Subtask, Task } from "./types";

export const STORAGE_KEY = "checklist:v2";
export const LEGACY_STORAGE_KEY = "checklist:v1";

function isSubtask(value: unknown): value is Subtask {
  if (!value || typeof value !== "object") return false;
  const subtask = value as Subtask;
  return (
    typeof subtask.id === "string" &&
    typeof subtask.name === "string" &&
    typeof subtask.completed === "boolean" &&
    typeof subtask.order === "number"
  );
}

function isTask(value: unknown): value is Task {
  if (!value || typeof value !== "object") return false;
  const task = value as Task;
  return (
    typeof task.id === "string" &&
    typeof task.name === "string" &&
    typeof task.completed === "boolean" &&
    typeof task.order === "number" &&
    Array.isArray(task.subtasks) &&
    task.subtasks.every(isSubtask)
  );
}

function isValidState(value: unknown): value is ChecklistState {
  if (!value || typeof value !== "object") return false;
  const state = value as ChecklistState;
  if (state.version !== 2 || !Array.isArray(state.categories)) return false;

  return state.categories.every(
    (category) =>
      typeof category?.id === "string" &&
      typeof category?.name === "string" &&
      typeof category?.order === "number" &&
      Array.isArray(category.tasks) &&
      category.tasks.every(isTask),
  );
}

function isLegacyState(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const state = value as { version?: number; categories?: unknown };
  return state.version === 1 && Array.isArray(state.categories);
}

function migrateLegacyState(raw: unknown): ChecklistState | null {
  if (!isLegacyState(raw)) return null;
  const legacy = raw as {
    categories: ChecklistState["categories"];
  };

  return {
    version: 2,
    categories: migrateCategories(legacy.categories),
  };
}

export function loadState(): ChecklistState {
  if (typeof window === "undefined") {
    return { version: 2, categories: [] };
  }

  try {
    const currentRaw = window.localStorage.getItem(STORAGE_KEY);
    if (currentRaw) {
      const parsed: unknown = JSON.parse(currentRaw);
      if (isValidState(parsed)) {
        return {
          version: 2,
          categories: migrateCategories(parsed.categories),
        };
      }

      const migratedCurrent = migrateLegacyState(parsed);
      if (migratedCurrent) {
        saveState(migratedCurrent);
        return migratedCurrent;
      }
    }

    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsed: unknown = JSON.parse(legacyRaw);
      const migrated = migrateLegacyState(parsed);
      if (migrated) {
        saveState(migrated);
        return migrated;
      }

      if (isValidState(parsed)) {
        const normalized = {
          version: 2 as const,
          categories: migrateCategories(parsed.categories),
        };
        saveState(normalized);
        return normalized;
      }
    }

    const seed = createSeedState();
    saveState(seed);
    return seed;
  } catch {
    const seed = createSeedState();
    saveState(seed);
    return seed;
  }
}

export function saveState(state: ChecklistState): void {
  if (typeof window === "undefined") return;
  const normalized: ChecklistState = {
    version: 2,
    categories: migrateCategories(state.categories),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
}
