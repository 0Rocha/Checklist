import type { Category, ChecklistState, Subtask, Task } from "./types";

function id(): string {
  return crypto.randomUUID();
}

function emptySubtasks(): Subtask[] {
  return [];
}

export function createSeedState(): ChecklistState {
  return {
    version: 2,
    categories: [
      {
        id: id(),
        name: "Suporte",
        order: 0,
        tasks: [
          {
            id: id(),
            name: "WhatsApp",
            completed: false,
            order: 0,
            subtasks: emptySubtasks(),
          },
          {
            id: id(),
            name: "Ticket",
            completed: false,
            order: 1,
            subtasks: emptySubtasks(),
          },
          {
            id: id(),
            name: "WhatsApp pendentes",
            completed: false,
            order: 2,
            subtasks: emptySubtasks(),
          },
          {
            id: id(),
            name: "Urgentes",
            completed: false,
            order: 3,
            subtasks: emptySubtasks(),
          },
        ],
      },
      {
        id: id(),
        name: "Dev",
        order: 1,
        tasks: [
          {
            id: id(),
            name: "Front-end",
            completed: false,
            order: 0,
            subtasks: emptySubtasks(),
          },
          {
            id: id(),
            name: "Sistema web",
            completed: false,
            order: 1,
            subtasks: emptySubtasks(),
          },
          {
            id: id(),
            name: "Checklist web",
            completed: false,
            order: 2,
            subtasks: emptySubtasks(),
          },
        ],
      },
    ],
  };
}

export function ensureTaskShape(task: Partial<Task> & {
  id: string;
  name: string;
  completed: boolean;
  order: number;
}): Task {
  const subtasks = Array.isArray(task.subtasks)
    ? task.subtasks.map((subtask, index) => ({
        id: typeof subtask.id === "string" ? subtask.id : crypto.randomUUID(),
        name: typeof subtask.name === "string" ? subtask.name : "",
        completed: Boolean(subtask.completed),
        order: typeof subtask.order === "number" ? subtask.order : index,
      }))
    : [];

  return {
    id: task.id,
    name: task.name,
    completed: task.completed,
    order: task.order,
    subtasks,
  };
}

export function migrateCategories(categories: Category[]): Category[] {
  return categories.map((category, categoryIndex) => ({
    id: category.id,
    name: category.name,
    order:
      typeof category.order === "number" ? category.order : categoryIndex,
    tasks: (category.tasks ?? []).map((task, taskIndex) =>
      ensureTaskShape({
        ...task,
        order: typeof task.order === "number" ? task.order : taskIndex,
      }),
    ),
  }));
}
