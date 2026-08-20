"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  exportFilename,
  importMerge,
  importReplace,
  parseCsv,
  serializeCsv,
  type CsvParseResult,
} from "@/lib/csv";
import {
  commitChecklistState,
  getChecklistSnapshot,
  getServerChecklistSnapshot,
  subscribeChecklist,
} from "@/lib/checklistStore";
import type {
  Category,
  ChecklistState,
  Progress,
  Subtask,
  Task,
} from "@/lib/types";

function createId(): string {
  return crypto.randomUUID();
}

function sortByOrder<T extends { order: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.order - b.order);
}

function reindexSubtasks(subtasks: Subtask[]): Subtask[] {
  return sortByOrder(subtasks).map((subtask, index) => ({
    ...subtask,
    order: index,
  }));
}

function reindexTasks(tasks: Task[]): Task[] {
  return sortByOrder(tasks).map((task, index) => ({
    ...task,
    order: index,
    subtasks: reindexSubtasks(task.subtasks ?? []),
  }));
}

function reindexCategories(categories: Category[]): Category[] {
  return sortByOrder(categories).map((category, index) => ({
    ...category,
    order: index,
    tasks: reindexTasks(category.tasks),
  }));
}

function normalize(next: ChecklistState): ChecklistState {
  return {
    version: 2,
    categories: reindexCategories(next.categories),
  };
}

function calcProgress(tasks: Task[]): Progress {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

function mapTask(
  current: ChecklistState,
  categoryId: string,
  taskId: string,
  mapper: (task: Task) => Task,
): ChecklistState {
  return {
    ...current,
    categories: current.categories.map((category) => {
      if (category.id !== categoryId) return category;
      return {
        ...category,
        tasks: category.tasks.map((task) =>
          task.id === taskId ? mapper(task) : task,
        ),
      };
    }),
  };
}

export function useChecklist() {
  const state = useSyncExternalStore(
    subscribeChecklist,
    getChecklistSnapshot,
    getServerChecklistSnapshot,
  );

  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const update = useCallback(
    (updater: (current: ChecklistState) => ChecklistState) => {
      const current = getChecklistSnapshot();
      const next = normalize(updater(current));
      commitChecklistState(next);
    },
    [],
  );

  const categories = useMemo(
    () => sortByOrder(state.categories),
    [state.categories],
  );

  const overallProgress = useMemo(() => {
    const allTasks = categories.flatMap((category) => category.tasks);
    return calcProgress(allTasks);
  }, [categories]);

  const getCategoryProgress = useCallback(
    (categoryId: string): Progress => {
      const category = state.categories.find((item) => item.id === categoryId);
      return calcProgress(category?.tasks ?? []);
    },
    [state.categories],
  );

  const addCategory = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      update((current) => ({
        ...current,
        categories: [
          ...current.categories,
          {
            id: createId(),
            name: trimmed,
            order: current.categories.length,
            tasks: [],
          },
        ],
      }));
    },
    [update],
  );

  const renameCategory = useCallback(
    (categoryId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      update((current) => ({
        ...current,
        categories: current.categories.map((category) =>
          category.id === categoryId
            ? { ...category, name: trimmed }
            : category,
        ),
      }));
    },
    [update],
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      update((current) => ({
        ...current,
        categories: current.categories.filter(
          (category) => category.id !== categoryId,
        ),
      }));
    },
    [update],
  );

  const addTask = useCallback(
    (categoryId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      update((current) => ({
        ...current,
        categories: current.categories.map((category) => {
          if (category.id !== categoryId) return category;
          return {
            ...category,
            tasks: [
              ...category.tasks,
              {
                id: createId(),
                name: trimmed,
                completed: false,
                order: category.tasks.length,
                subtasks: [],
              },
            ],
          };
        }),
      }));
    },
    [update],
  );

  const renameTask = useCallback(
    (categoryId: string, taskId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      update((current) =>
        mapTask(current, categoryId, taskId, (task) => ({
          ...task,
          name: trimmed,
        })),
      );
    },
    [update],
  );

  const deleteTask = useCallback(
    (categoryId: string, taskId: string) => {
      update((current) => ({
        ...current,
        categories: current.categories.map((category) => {
          if (category.id !== categoryId) return category;
          return {
            ...category,
            tasks: category.tasks.filter((task) => task.id !== taskId),
          };
        }),
      }));
    },
    [update],
  );

  const toggleTask = useCallback(
    (categoryId: string, taskId: string) => {
      update((current) =>
        mapTask(current, categoryId, taskId, (task) => ({
          ...task,
          completed: !task.completed,
        })),
      );
    },
    [update],
  );

  const moveTask = useCallback(
    (fromCategoryId: string, taskId: string, toCategoryId: string) => {
      if (fromCategoryId === toCategoryId) return;

      update((current) => {
        const fromCategory = current.categories.find(
          (category) => category.id === fromCategoryId,
        );
        const task = fromCategory?.tasks.find((item) => item.id === taskId);
        if (!task) return current;

        return {
          ...current,
          categories: current.categories.map((category) => {
            if (category.id === fromCategoryId) {
              return {
                ...category,
                tasks: category.tasks.filter((item) => item.id !== taskId),
              };
            }
            if (category.id === toCategoryId) {
              return {
                ...category,
                tasks: [
                  ...category.tasks,
                  {
                    ...task,
                    subtasks: [...(task.subtasks ?? [])],
                    order: category.tasks.length,
                  },
                ],
              };
            }
            return category;
          }),
        };
      });
    },
    [update],
  );

  const reorderTasks = useCallback(
    (categoryId: string, fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;

      update((current) => ({
        ...current,
        categories: current.categories.map((category) => {
          if (category.id !== categoryId) return category;

          const tasks = sortByOrder(category.tasks);
          const [moved] = tasks.splice(fromIndex, 1);
          if (!moved) return category;
          tasks.splice(toIndex, 0, moved);

          return {
            ...category,
            tasks: tasks.map((task, index) => ({ ...task, order: index })),
          };
        }),
      }));
    },
    [update],
  );

  const addSubtask = useCallback(
    (categoryId: string, taskId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      update((current) =>
        mapTask(current, categoryId, taskId, (task) => ({
          ...task,
          subtasks: [
            ...(task.subtasks ?? []),
            {
              id: createId(),
              name: trimmed,
              completed: false,
              order: (task.subtasks ?? []).length,
            },
          ],
        })),
      );
    },
    [update],
  );

  const renameSubtask = useCallback(
    (
      categoryId: string,
      taskId: string,
      subtaskId: string,
      name: string,
    ) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      update((current) =>
        mapTask(current, categoryId, taskId, (task) => ({
          ...task,
          subtasks: (task.subtasks ?? []).map((subtask) =>
            subtask.id === subtaskId
              ? { ...subtask, name: trimmed }
              : subtask,
          ),
        })),
      );
    },
    [update],
  );

  const deleteSubtask = useCallback(
    (categoryId: string, taskId: string, subtaskId: string) => {
      update((current) =>
        mapTask(current, categoryId, taskId, (task) => {
          const subtasks = (task.subtasks ?? []).filter(
            (subtask) => subtask.id !== subtaskId,
          );
          const allDone =
            subtasks.length > 0 && subtasks.every((item) => item.completed);
          return {
            ...task,
            subtasks,
            completed: allDone ? true : task.completed,
          };
        }),
      );
    },
    [update],
  );

  const toggleSubtask = useCallback(
    (categoryId: string, taskId: string, subtaskId: string) => {
      update((current) =>
        mapTask(current, categoryId, taskId, (task) => {
          const subtasks = (task.subtasks ?? []).map((subtask) =>
            subtask.id === subtaskId
              ? { ...subtask, completed: !subtask.completed }
              : subtask,
          );

          const allDone =
            subtasks.length > 0 && subtasks.every((item) => item.completed);
          const anyIncomplete = subtasks.some((item) => !item.completed);

          let completed = task.completed;
          if (allDone) completed = true;
          else if (anyIncomplete) completed = false;

          return { ...task, subtasks, completed };
        }),
      );
    },
    [update],
  );

  const reorderSubtasks = useCallback(
    (
      categoryId: string,
      taskId: string,
      fromIndex: number,
      toIndex: number,
    ) => {
      if (fromIndex === toIndex) return;

      update((current) =>
        mapTask(current, categoryId, taskId, (task) => {
          const subtasks = sortByOrder(task.subtasks ?? []);
          const [moved] = subtasks.splice(fromIndex, 1);
          if (!moved) return task;
          subtasks.splice(toIndex, 0, moved);
          return {
            ...task,
            subtasks: subtasks.map((subtask, index) => ({
              ...subtask,
              order: index,
            })),
          };
        }),
      );
    },
    [update],
  );

  const exportCsv = useCallback(() => {
    const content = serializeCsv(state);
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFilename();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [state]);

  const previewCsv = useCallback((content: string): CsvParseResult => {
    return parseCsv(content);
  }, []);

  const applyCsvImport = useCallback(
    (content: string, mode: "merge" | "replace"): CsvParseResult => {
      const parsed = parseCsv(content);
      if (!parsed.ok) return parsed;

      update((current) =>
        mode === "replace"
          ? importReplace(parsed.rows)
          : importMerge(current, parsed.rows),
      );

      return parsed;
    },
    [update],
  );

  return {
    hydrated,
    categories,
    overallProgress,
    getCategoryProgress,
    addCategory,
    renameCategory,
    deleteCategory,
    addTask,
    renameTask,
    deleteTask,
    toggleTask,
    moveTask,
    reorderTasks,
    addSubtask,
    renameSubtask,
    deleteSubtask,
    toggleSubtask,
    reorderSubtasks,
    exportCsv,
    previewCsv,
    applyCsvImport,
    hasData: categories.length > 0,
  };
}
