"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import type { Category, Progress } from "@/lib/types";
import { TaskItem } from "./TaskItem";

type CategoryCardProps = {
  category: Category;
  categories: Category[];
  progress: Progress;
  onRename: () => void;
  onDelete: () => void;
  onAddTask: () => void;
  onEditTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleTask: (taskId: string) => void;
  onMoveTask: (taskId: string, toCategoryId: string) => void;
  onReorderTasks: (fromIndex: number, toIndex: number) => void;
  onAddSubtask: (taskId: string) => void;
  onEditSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onReorderSubtasks: (
    taskId: string,
    fromIndex: number,
    toIndex: number,
  ) => void;
};

export function CategoryCard({
  category,
  categories,
  progress,
  onRename,
  onDelete,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleTask,
  onMoveTask,
  onReorderTasks,
  onAddSubtask,
  onEditSubtask,
  onDeleteSubtask,
  onToggleSubtask,
  onReorderSubtasks,
}: CategoryCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const tasks = [...category.tasks].sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [menuOpen]);

  const handleDragStart =
    (index: number) => (event: DragEvent<HTMLElement>) => {
      setDragIndex(index);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(index));
    };

  const handleDragOver = (event: DragEvent<HTMLLIElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (index: number) => (event: DragEvent<HTMLLIElement>) => {
    event.preventDefault();
    const fromRaw = event.dataTransfer.getData("text/plain");
    const fromIndex = Number(fromRaw);
    if (Number.isNaN(fromIndex)) return;
    onReorderTasks(fromIndex, index);
    setDragIndex(null);
  };

  return (
    <section className="relative flex h-full flex-col overflow-visible rounded-2xl border border-border bg-surface shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3 rounded-t-2xl border-b border-border-subtle bg-surface-muted/80 px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold uppercase tracking-wide text-fg">
            {category.name}
          </h2>
          <p className="mt-0.5 text-xs text-fg-muted">
            {progress.completed}/{progress.total} concluídas
            {progress.total > 0 ? ` · ${progress.percent}%` : ""}
          </p>
        </div>

        <div className="relative z-30 shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-lg px-2 py-1 text-fg-subtle transition hover:bg-surface hover:text-fg"
            aria-label="Ações da categoria"
          >
            ⋮
          </button>
          {menuOpen ? (
            <div className="absolute right-0 z-40 mt-1 w-44 overflow-hidden rounded-xl border border-border bg-surface-raised py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  queueMicrotask(() => onRename());
                }}
                className="block w-full px-3 py-2 text-left text-sm text-fg transition hover:bg-surface-muted"
              >
                Editar nome
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  queueMicrotask(() => onDelete());
                }}
                className="block w-full px-3 py-2 text-left text-sm text-danger transition hover:bg-danger-muted"
              >
                Excluir categoria
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-visible rounded-b-2xl px-2 py-2">
        {tasks.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
            <p className="text-sm text-fg-muted">
              Nenhuma tarefa nesta categoria.
            </p>
            <button
              type="button"
              onClick={onAddTask}
              className="mt-3 text-sm font-medium text-accent-fg hover:text-accent-hover"
            >
              + Adicionar tarefa
            </button>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {tasks.map((task, index) => (
              <TaskItem
                key={task.id}
                task={task}
                categoryId={category.id}
                categories={categories}
                isDragging={dragIndex === index}
                onToggle={() => onToggleTask(task.id)}
                onEdit={() => onEditTask(task.id)}
                onDelete={() => onDeleteTask(task.id)}
                onMove={(toCategoryId) => onMoveTask(task.id, toCategoryId)}
                onAddSubtask={() => onAddSubtask(task.id)}
                onEditSubtask={(subtaskId) =>
                  onEditSubtask(task.id, subtaskId)
                }
                onDeleteSubtask={(subtaskId) =>
                  onDeleteSubtask(task.id, subtaskId)
                }
                onToggleSubtask={(subtaskId) =>
                  onToggleSubtask(task.id, subtaskId)
                }
                onReorderSubtasks={(fromIndex, toIndex) =>
                  onReorderSubtasks(task.id, fromIndex, toIndex)
                }
                onDragStart={handleDragStart(index)}
                onDragOver={handleDragOver}
                onDrop={handleDrop(index)}
                onDragEnd={() => setDragIndex(null)}
              />
            ))}
          </ul>
        )}

        {tasks.length > 0 ? (
          <button
            type="button"
            onClick={onAddTask}
            className="mt-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-accent-fg transition hover:bg-accent-muted"
          >
            + Adicionar tarefa
          </button>
        ) : null}
      </div>
    </section>
  );
}
