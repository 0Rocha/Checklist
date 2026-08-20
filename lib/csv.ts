import type { Category, ChecklistState, CsvRow, Subtask, Task } from "./types";

export type CsvParseResult =
  | { ok: true; rows: CsvRow[] }
  | { ok: false; error: string };

function createId(): string {
  return crypto.randomUUID();
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  result.push(current.trim());
  return result;
}

function escapeCsvValue(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function parseCompleted(value: string): boolean | null {
  const normalized = value.trim().toLowerCase();
  if (["true", "1", "yes", "sim"].includes(normalized)) return true;
  if (["false", "0", "no", "nao", "não"].includes(normalized)) return false;
  return null;
}

export function parseCsv(content: string): CsvParseResult {
  const text = content.replace(/^\uFEFF/, "").trim();
  if (!text) {
    return { ok: false, error: "O arquivo CSV está vazio." };
  }

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      error: "O CSV precisa de um cabeçalho e pelo menos uma linha de dados.",
    };
  }

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const categoriaIdx = header.indexOf("categoria");
  const tarefaIdx = header.indexOf("tarefa");
  const concluidaIdx = header.indexOf("concluida");
  const subtarefaIdx = header.indexOf("subtarefa");

  if (categoriaIdx === -1 || tarefaIdx === -1 || concluidaIdx === -1) {
    return {
      ok: false,
      error:
        "Cabeçalho inválido. Use: categoria,tarefa,concluida ou categoria,tarefa,subtarefa,concluida",
    };
  }

  const rows: CsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const categoria = cols[categoriaIdx]?.trim() ?? "";
    const tarefa = cols[tarefaIdx]?.trim() ?? "";
    const subtarefaRaw =
      subtarefaIdx >= 0 ? (cols[subtarefaIdx]?.trim() ?? "") : "";
    const concluidaRaw = cols[concluidaIdx] ?? "";
    const concluida = parseCompleted(concluidaRaw);

    if (!categoria || !tarefa) {
      return {
        ok: false,
        error: `Linha ${i + 1}: categoria e tarefa são obrigatórias.`,
      };
    }

    if (concluida === null) {
      return {
        ok: false,
        error: `Linha ${i + 1}: valor de "concluida" inválido ("${concluidaRaw}"). Use true ou false.`,
      };
    }

    rows.push({
      categoria,
      tarefa,
      subtarefa: subtarefaRaw.length > 0 ? subtarefaRaw : null,
      concluida,
    });
  }

  return { ok: true, rows };
}

export function serializeCsv(state: ChecklistState): string {
  const lines = ["categoria,tarefa,subtarefa,concluida"];

  const categories = [...state.categories].sort((a, b) => a.order - b.order);

  for (const category of categories) {
    const tasks = [...category.tasks].sort((a, b) => a.order - b.order);
    for (const task of tasks) {
      lines.push(
        [
          escapeCsvValue(category.name),
          escapeCsvValue(task.name),
          "",
          task.completed ? "true" : "false",
        ].join(","),
      );

      const subtasks = [...(task.subtasks ?? [])].sort(
        (a, b) => a.order - b.order,
      );
      for (const subtask of subtasks) {
        lines.push(
          [
            escapeCsvValue(category.name),
            escapeCsvValue(task.name),
            escapeCsvValue(subtask.name),
            subtask.completed ? "true" : "false",
          ].join(","),
        );
      }
    }
  }

  return lines.join("\n");
}

export function exportFilename(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `checklist-${yyyy}-${mm}-${dd}.csv`;
}

function findOrCreateCategory(
  categories: Category[],
  name: string,
): Category {
  const existing = categories.find(
    (category) => category.name.toLowerCase() === name.toLowerCase(),
  );
  if (existing) return existing;

  const category: Category = {
    id: createId(),
    name,
    order: categories.length,
    tasks: [],
  };
  categories.push(category);
  return category;
}

function findOrCreateTask(
  category: Category,
  name: string,
  completed?: boolean,
): Task {
  const existing = category.tasks.find(
    (task) => task.name.toLowerCase() === name.toLowerCase(),
  );
  if (existing) {
    if (typeof completed === "boolean") {
      existing.completed = completed;
    }
    if (!Array.isArray(existing.subtasks)) {
      existing.subtasks = [];
    }
    return existing;
  }

  const task: Task = {
    id: createId(),
    name,
    completed: completed ?? false,
    order: category.tasks.length,
    subtasks: [],
  };
  category.tasks.push(task);
  return task;
}

function addSubtaskIfMissing(
  task: Task,
  name: string,
  completed: boolean,
): void {
  const exists = task.subtasks.some(
    (subtask) => subtask.name.toLowerCase() === name.toLowerCase(),
  );
  if (exists) return;

  const subtask: Subtask = {
    id: createId(),
    name,
    completed,
    order: task.subtasks.length,
  };
  task.subtasks.push(subtask);
}

function rowsToCategories(rows: CsvRow[]): Category[] {
  const categories: Category[] = [];

  for (const row of rows) {
    const category = findOrCreateCategory(categories, row.categoria);

    if (row.subtarefa) {
      const task = findOrCreateTask(category, row.tarefa);
      addSubtaskIfMissing(task, row.subtarefa, row.concluida);
    } else {
      findOrCreateTask(category, row.tarefa, row.concluida);
    }
  }

  return categories;
}

export function importReplace(rows: CsvRow[]): ChecklistState {
  return {
    version: 2,
    categories: rowsToCategories(rows),
  };
}

export function importMerge(
  current: ChecklistState,
  rows: CsvRow[],
): ChecklistState {
  const categories = current.categories.map((category) => ({
    ...category,
    tasks: category.tasks.map((task) => ({
      ...task,
      subtasks: [...(task.subtasks ?? [])],
    })),
  }));

  for (const row of rows) {
    const category = findOrCreateCategory(categories, row.categoria);

    if (row.subtarefa) {
      const task = findOrCreateTask(category, row.tarefa);
      addSubtaskIfMissing(task, row.subtarefa, row.concluida);
    } else {
      const existing = category.tasks.find(
        (task) => task.name.toLowerCase() === row.tarefa.toLowerCase(),
      );
      if (existing) continue;
      findOrCreateTask(category, row.tarefa, row.concluida);
    }
  }

  return { version: 2, categories };
}
