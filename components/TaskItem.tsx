"use client";

import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type MouseEvent,
} from "react";
import type { Category, Subtask, Task } from "@/lib/types";

type TaskItemProps = {
  task: Task;
  categoryId: string;
  categories: Category[];
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (toCategoryId: string) => void;
  onAddSubtask: () => void;
  onEditSubtask: (subtaskId: string) => void;
  onDeleteSubtask: (subtaskId: string) => void;
  onToggleSubtask: (subtaskId: string) => void;
  onReorderSubtasks: (fromIndex: number, toIndex: number) => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragOver: (event: DragEvent<HTMLLIElement>) => void;
  onDrop: (event: DragEvent<HTMLLIElement>) => void;
  onDragEnd: () => void;
  isDragging: boolean;
};

export function TaskItem({
  task,
  categoryId,
  categories,
  onToggle,
  onEdit,
  onDelete,
  onMove,
  onAddSubtask,
  onEditSubtask,
  onDeleteSubtask,
  onToggleSubtask,
  onReorderSubtasks,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  isDragging,
}: TaskItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [expanded, setExpanded] = useState(
    () => (task.subtasks?.length ?? 0) > 0,
  );
  const [subDragIndex, setSubDragIndex] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const subtasks = [...(task.subtasks ?? [])].sort((a, b) => a.order - b.order);
  const subCompleted = subtasks.filter((item) => item.completed).length;
  const hasSubtasks = subtasks.length > 0;

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
        setMoveOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [menuOpen]);

  const otherCategories = categories.filter(
    (category) => category.id !== categoryId,
  );

  const stop = (event: MouseEvent) => {
    event.stopPropagation();
  };

  const handleSubDragStart =
    (index: number) => (event: DragEvent<HTMLElement>) => {
      event.stopPropagation();
      setSubDragIndex(index);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/subtask", String(index));
    };

  const handleSubDragOver = (event: DragEvent<HTMLLIElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
  };

  const handleSubDrop =
    (index: number) => (event: DragEvent<HTMLLIElement>) => {
      event.preventDefault();
      event.stopPropagation();
      const fromRaw = event.dataTransfer.getData("text/subtask");
      const fromIndex = Number(fromRaw);
      if (Number.isNaN(fromIndex)) return;
      onReorderSubtasks(fromIndex, index);
      setSubDragIndex(null);
    };

  return (
    <li
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`relative rounded-xl border border-transparent transition ${
        isDragging
          ? "border-accent/40 bg-accent-muted opacity-60"
          : "hover:border-border-subtle hover:bg-surface-muted"
      }`}
    >
      <div className="group flex items-center gap-1.5 px-2 py-1.5">
        <span
          draggable
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          className="cursor-grab touch-none px-1 text-fg-subtle group-hover:text-fg-muted active:cursor-grabbing"
          title="Arrastar para reordenar"
          aria-label="Arrastar para reordenar"
          role="button"
          tabIndex={0}
        >
          ⋮⋮
        </span>

        <button
          type="button"
          onClick={(event) => {
            stop(event);
            setExpanded((value) => !value);
          }}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs text-fg-subtle transition hover:bg-surface-raised hover:text-fg"
          aria-label={expanded ? "Recolher subtarefas" : "Expandir subtarefas"}
          aria-expanded={expanded}
        >
          {expanded ? "▾" : "▸"}
        </button>

        <button
          type="button"
          onClick={onToggle}
          aria-label={
            task.completed
              ? "Desmarcar tarefa"
              : "Marcar tarefa como concluída"
          }
          aria-pressed={task.completed}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
            task.completed
              ? "border-accent bg-accent text-white"
              : "border-checkbox-border bg-checkbox-bg text-transparent hover:border-accent"
          }`}
        >
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
            <path
              d="M3.5 8.5 6.5 11.5 12.5 4.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <span
          className={`min-w-0 flex-1 truncate text-sm transition ${
            task.completed ? "text-fg-subtle line-through" : "text-fg"
          }`}
        >
          {task.name}
        </span>

        {hasSubtasks ? (
          <span className="shrink-0 text-xs tabular-nums text-fg-subtle">
            {subCompleted}/{subtasks.length}
          </span>
        ) : null}

        <div className="relative z-30" ref={menuRef}>
          <button
            type="button"
            onClick={(event) => {
              stop(event);
              setMenuOpen((open) => !open);
              setMoveOpen(false);
            }}
            className="rounded-lg px-2 py-1 text-fg-subtle opacity-100 transition hover:bg-surface-raised hover:text-fg sm:opacity-0 sm:group-hover:opacity-100"
            aria-label="Ações da tarefa"
          >
            ⋮
          </button>

          {menuOpen ? (
            <div className="absolute right-0 z-40 mt-1 w-48 overflow-hidden rounded-xl border border-border bg-surface-raised py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  queueMicrotask(() => onEdit());
                }}
                className="block w-full px-3 py-2 text-left text-sm text-fg transition hover:bg-surface-muted"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setExpanded(true);
                  queueMicrotask(() => onAddSubtask());
                }}
                className="block w-full px-3 py-2 text-left text-sm text-fg transition hover:bg-surface-muted"
              >
                + Subtarefa
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  queueMicrotask(() => onDelete());
                }}
                className="block w-full px-3 py-2 text-left text-sm text-danger transition hover:bg-danger-muted"
              >
                Excluir
              </button>
              {otherCategories.length > 0 ? (
                <div className="border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setMoveOpen((open) => !open)}
                    className="block w-full px-3 py-2 text-left text-sm text-fg transition hover:bg-surface-muted"
                  >
                    Mover para…
                  </button>
                  {moveOpen
                    ? otherCategories.map((category) => (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            setMoveOpen(false);
                            queueMicrotask(() => onMove(category.id));
                          }}
                          className="block w-full px-3 py-2 pl-5 text-left text-sm text-fg-muted transition hover:bg-accent-muted hover:text-accent-fg"
                        >
                          {category.name}
                        </button>
                      ))
                    : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {expanded ? (
        <div className="pb-2 pl-10 pr-2">
          {hasSubtasks ? (
            <ul className="space-y-0.5 border-l border-border pl-3">
              {subtasks.map((subtask, index) => (
                <SubtaskRow
                  key={subtask.id}
                  subtask={subtask}
                  isDragging={subDragIndex === index}
                  onToggle={() => onToggleSubtask(subtask.id)}
                  onEdit={() => onEditSubtask(subtask.id)}
                  onDelete={() => onDeleteSubtask(subtask.id)}
                  onDragStart={handleSubDragStart(index)}
                  onDragOver={handleSubDragOver}
                  onDrop={handleSubDrop(index)}
                  onDragEnd={() => setSubDragIndex(null)}
                />
              ))}
            </ul>
          ) : (
            <p className="pl-3 text-xs text-fg-subtle">
              Nenhuma subtarefa ainda.
            </p>
          )}
          <button
            type="button"
            onClick={onAddSubtask}
            className="mt-1 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-accent-fg transition hover:bg-accent-muted"
          >
            + Adicionar subtarefa
          </button>
        </div>
      ) : null}
    </li>
  );
}

type SubtaskRowProps = {
  subtask: Subtask;
  isDragging: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragOver: (event: DragEvent<HTMLLIElement>) => void;
  onDrop: (event: DragEvent<HTMLLIElement>) => void;
  onDragEnd: () => void;
};

function SubtaskRow({
  subtask,
  isDragging,
  onToggle,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: SubtaskRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  return (
    <li
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`group relative flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition ${
        isDragging ? "bg-accent-muted opacity-60" : "hover:bg-surface"
      }`}
    >
      <span
        draggable
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        className="cursor-grab px-0.5 text-[10px] text-fg-subtle active:cursor-grabbing"
        title="Arrastar para reordenar"
        aria-label="Arrastar subtarefa"
        role="button"
        tabIndex={0}
      >
        ⋮⋮
      </span>

      <button
        type="button"
        onClick={onToggle}
        aria-label={
          subtask.completed
            ? "Desmarcar subtarefa"
            : "Marcar subtarefa como concluída"
        }
        aria-pressed={subtask.completed}
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
          subtask.completed
            ? "border-accent bg-accent text-white"
            : "border-checkbox-border bg-checkbox-bg text-transparent hover:border-accent"
        }`}
      >
        <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" aria-hidden>
          <path
            d="M3.5 8.5 6.5 11.5 12.5 4.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <span
        className={`min-w-0 flex-1 truncate text-xs transition ${
          subtask.completed ? "text-fg-subtle line-through" : "text-fg-muted"
        }`}
      >
        {subtask.name}
      </span>

      <div className="relative z-30" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="rounded px-1.5 py-0.5 text-fg-subtle opacity-100 transition hover:bg-surface-muted hover:text-fg sm:opacity-0 sm:group-hover:opacity-100"
          aria-label="Ações da subtarefa"
        >
          ⋮
        </button>
        {menuOpen ? (
          <div className="absolute right-0 z-40 mt-1 w-36 overflow-hidden rounded-xl border border-border bg-surface-raised py-1 shadow-xl">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                queueMicrotask(() => onEdit());
              }}
              className="block w-full px-3 py-2 text-left text-sm text-fg transition hover:bg-surface-muted"
            >
              Editar
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                queueMicrotask(() => onDelete());
              }}
              className="block w-full px-3 py-2 text-left text-sm text-danger transition hover:bg-danger-muted"
            >
              Excluir
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}
