export type Subtask = {
  id: string;
  name: string;
  completed: boolean;
  order: number;
};

export type Task = {
  id: string;
  name: string;
  completed: boolean;
  order: number;
  subtasks: Subtask[];
};

export type Category = {
  id: string;
  name: string;
  order: number;
  tasks: Task[];
};

export type ChecklistState = {
  version: 2;
  categories: Category[];
};

export type Progress = {
  completed: number;
  total: number;
  percent: number;
};

export type CsvRow = {
  categoria: string;
  tarefa: string;
  subtarefa: string | null;
  concluida: boolean;
};
