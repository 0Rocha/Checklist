"use client";

import { useCallback, useMemo, useState } from "react";
import { CategoryCard } from "@/components/CategoryCard";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import {
  ImportCsvDialog,
  useCsvFilePicker,
} from "@/components/ImportCsvDialog";
import { Modal, NameForm } from "@/components/Modal";
import { ToastViewport, type ToastMessage } from "@/components/Toast";
import { useChecklist } from "@/hooks/useChecklist";

type NameModal =
  | { type: "category-create" }
  | { type: "category-rename"; categoryId: string; name: string }
  | { type: "task-create"; categoryId: string }
  | {
      type: "task-rename";
      categoryId: string;
      taskId: string;
      name: string;
    }
  | { type: "subtask-create"; categoryId: string; taskId: string }
  | {
      type: "subtask-rename";
      categoryId: string;
      taskId: string;
      subtaskId: string;
      name: string;
    };

type ConfirmModal =
  | {
      type: "delete-category";
      categoryId: string;
      name: string;
      taskCount: number;
    }
  | {
      type: "delete-task";
      categoryId: string;
      taskId: string;
      name: string;
    }
  | {
      type: "delete-subtask";
      categoryId: string;
      taskId: string;
      subtaskId: string;
      name: string;
    };

export default function HomePage() {
  const checklist = useChecklist();
  const csvPicker = useCsvFilePicker();

  const [nameModal, setNameModal] = useState<NameModal | null>(null);
  const [confirmModal, setConfirmModal] = useState<ConfirmModal | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (text: string, type: ToastMessage["type"] = "success") => {
      const id = crypto.randomUUID();
      setToasts((current) => [...current, { id, text, type }]);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const preview = useMemo(() => {
    if (!csvPicker.content) {
      if (
        csvPicker.fileName &&
        !csvPicker.fileName.toLowerCase().endsWith(".csv")
      ) {
        return {
          ready: false,
          error: "Selecione um arquivo com extensão .csv.",
        };
      }
      return { ready: false, error: null as string | null };
    }

    const result = checklist.previewCsv(csvPicker.content);
    if (!result.ok) {
      return { ready: false, error: result.error };
    }
    return { ready: true, error: null as string | null };
  }, [checklist, csvPicker.content, csvPicker.fileName]);

  const closeImport = () => {
    setImportOpen(false);
    csvPicker.reset();
  };

  if (!checklist.hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-app-bg text-sm text-fg-muted">
        Carregando checklist…
      </div>
    );
  }

  return (
    <div className="app-shell">
      {csvPicker.input}

      <Header
        progress={checklist.overallProgress}
        onNewCategory={() => setNameModal({ type: "category-create" })}
        onImport={() => {
          csvPicker.reset();
          setImportOpen(true);
        }}
        onExport={() => {
          checklist.exportCsv();
          pushToast("CSV exportado com sucesso.");
        }}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {!checklist.hasData ? (
          <EmptyState
            title="Seu checklist está vazio."
            description="Crie categorias e organize suas tarefas do jeito que fizer sentido para você."
            actionLabel="+ Criar primeira categoria"
            onAction={() => setNameModal({ type: "category-create" })}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {checklist.categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                categories={checklist.categories}
                progress={checklist.getCategoryProgress(category.id)}
                onRename={() =>
                  setNameModal({
                    type: "category-rename",
                    categoryId: category.id,
                    name: category.name,
                  })
                }
                onDelete={() =>
                  setConfirmModal({
                    type: "delete-category",
                    categoryId: category.id,
                    name: category.name,
                    taskCount: category.tasks.length,
                  })
                }
                onAddTask={() =>
                  setNameModal({
                    type: "task-create",
                    categoryId: category.id,
                  })
                }
                onEditTask={(taskId) => {
                  const task = category.tasks.find((item) => item.id === taskId);
                  if (!task) return;
                  setNameModal({
                    type: "task-rename",
                    categoryId: category.id,
                    taskId,
                    name: task.name,
                  });
                }}
                onDeleteTask={(taskId) => {
                  const task = category.tasks.find((item) => item.id === taskId);
                  if (!task) return;
                  setConfirmModal({
                    type: "delete-task",
                    categoryId: category.id,
                    taskId,
                    name: task.name,
                  });
                }}
                onToggleTask={(taskId) => {
                  checklist.toggleTask(category.id, taskId);
                }}
                onMoveTask={(taskId, toCategoryId) => {
                  checklist.moveTask(category.id, taskId, toCategoryId);
                  const target = checklist.categories.find(
                    (item) => item.id === toCategoryId,
                  );
                  pushToast(
                    target
                      ? `Tarefa movida para “${target.name}”.`
                      : "Tarefa movida.",
                  );
                }}
                onReorderTasks={(fromIndex, toIndex) => {
                  checklist.reorderTasks(category.id, fromIndex, toIndex);
                }}
                onAddSubtask={(taskId) => {
                  setNameModal({
                    type: "subtask-create",
                    categoryId: category.id,
                    taskId,
                  });
                }}
                onEditSubtask={(taskId, subtaskId) => {
                  const task = category.tasks.find((item) => item.id === taskId);
                  const subtask = task?.subtasks.find(
                    (item) => item.id === subtaskId,
                  );
                  if (!subtask) return;
                  setNameModal({
                    type: "subtask-rename",
                    categoryId: category.id,
                    taskId,
                    subtaskId,
                    name: subtask.name,
                  });
                }}
                onDeleteSubtask={(taskId, subtaskId) => {
                  const task = category.tasks.find((item) => item.id === taskId);
                  const subtask = task?.subtasks.find(
                    (item) => item.id === subtaskId,
                  );
                  if (!subtask) return;
                  setConfirmModal({
                    type: "delete-subtask",
                    categoryId: category.id,
                    taskId,
                    subtaskId,
                    name: subtask.name,
                  });
                }}
                onToggleSubtask={(taskId, subtaskId) => {
                  checklist.toggleSubtask(category.id, taskId, subtaskId);
                }}
                onReorderSubtasks={(taskId, fromIndex, toIndex) => {
                  checklist.reorderSubtasks(
                    category.id,
                    taskId,
                    fromIndex,
                    toIndex,
                  );
                }}
              />
            ))}
          </div>
        )}
      </main>

      <Modal
        open={nameModal?.type === "category-create"}
        title="Nova categoria"
        description="Informe um nome para a categoria."
        onClose={() => setNameModal(null)}
      >
        <NameForm
          label="Nome"
          placeholder="Ex.: Suporte"
          submitLabel="Criar"
          onCancel={() => setNameModal(null)}
          onSubmit={(value) => {
            checklist.addCategory(value);
            setNameModal(null);
            pushToast(`Categoria “${value.trim()}” criada.`);
          }}
        />
      </Modal>

      <Modal
        open={nameModal?.type === "category-rename"}
        title="Renomear categoria"
        onClose={() => setNameModal(null)}
      >
        {nameModal?.type === "category-rename" ? (
          <NameForm
            label="Nome"
            placeholder="Nome da categoria"
            initialValue={nameModal.name}
            submitLabel="Salvar"
            onCancel={() => setNameModal(null)}
            onSubmit={(value) => {
              checklist.renameCategory(nameModal.categoryId, value);
              setNameModal(null);
              pushToast("Categoria renomeada.");
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={nameModal?.type === "task-create"}
        title="Nova tarefa"
        description="Informe o nome da tarefa."
        onClose={() => setNameModal(null)}
      >
        {nameModal?.type === "task-create" ? (
          <NameForm
            label="Nome"
            placeholder="Ex.: WhatsApp"
            submitLabel="Adicionar"
            onCancel={() => setNameModal(null)}
            onSubmit={(value) => {
              checklist.addTask(nameModal.categoryId, value);
              setNameModal(null);
              pushToast(`Tarefa “${value.trim()}” adicionada.`);
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={nameModal?.type === "task-rename"}
        title="Editar tarefa"
        onClose={() => setNameModal(null)}
      >
        {nameModal?.type === "task-rename" ? (
          <NameForm
            label="Nome"
            placeholder="Nome da tarefa"
            initialValue={nameModal.name}
            submitLabel="Salvar"
            onCancel={() => setNameModal(null)}
            onSubmit={(value) => {
              checklist.renameTask(
                nameModal.categoryId,
                nameModal.taskId,
                value,
              );
              setNameModal(null);
              pushToast("Tarefa atualizada.");
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={nameModal?.type === "subtask-create"}
        title="Nova subtarefa"
        description="Informe o nome da subtarefa."
        onClose={() => setNameModal(null)}
      >
        {nameModal?.type === "subtask-create" ? (
          <NameForm
            label="Nome"
            placeholder="Ex.: Criar componentes"
            submitLabel="Adicionar"
            onCancel={() => setNameModal(null)}
            onSubmit={(value) => {
              checklist.addSubtask(
                nameModal.categoryId,
                nameModal.taskId,
                value,
              );
              setNameModal(null);
              pushToast(`Subtarefa “${value.trim()}” adicionada.`);
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={nameModal?.type === "subtask-rename"}
        title="Editar subtarefa"
        onClose={() => setNameModal(null)}
      >
        {nameModal?.type === "subtask-rename" ? (
          <NameForm
            label="Nome"
            placeholder="Nome da subtarefa"
            initialValue={nameModal.name}
            submitLabel="Salvar"
            onCancel={() => setNameModal(null)}
            onSubmit={(value) => {
              checklist.renameSubtask(
                nameModal.categoryId,
                nameModal.taskId,
                nameModal.subtaskId,
                value,
              );
              setNameModal(null);
              pushToast("Subtarefa atualizada.");
            }}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmModal?.type === "delete-category"}
        title="Excluir categoria?"
        message={
          confirmModal?.type === "delete-category"
            ? confirmModal.taskCount > 0
              ? `A categoria “${confirmModal.name}” e suas ${confirmModal.taskCount} tarefa(s) serão removidas permanentemente.`
              : `A categoria “${confirmModal.name}” será removida permanentemente.`
            : ""
        }
        onCancel={() => setConfirmModal(null)}
        onConfirm={() => {
          if (confirmModal?.type !== "delete-category") return;
          checklist.deleteCategory(confirmModal.categoryId);
          setConfirmModal(null);
          pushToast(`Categoria “${confirmModal.name}” excluída.`);
        }}
      />

      <ConfirmDialog
        open={confirmModal?.type === "delete-task"}
        title="Excluir tarefa?"
        message={
          confirmModal?.type === "delete-task"
            ? `A tarefa “${confirmModal.name}” e suas subtarefas serão removidas permanentemente.`
            : ""
        }
        onCancel={() => setConfirmModal(null)}
        onConfirm={() => {
          if (confirmModal?.type !== "delete-task") return;
          checklist.deleteTask(confirmModal.categoryId, confirmModal.taskId);
          setConfirmModal(null);
          pushToast(`Tarefa “${confirmModal.name}” excluída.`);
        }}
      />

      <ConfirmDialog
        open={confirmModal?.type === "delete-subtask"}
        title="Excluir subtarefa?"
        message={
          confirmModal?.type === "delete-subtask"
            ? `A subtarefa “${confirmModal.name}” será removida permanentemente.`
            : ""
        }
        onCancel={() => setConfirmModal(null)}
        onConfirm={() => {
          if (confirmModal?.type !== "delete-subtask") return;
          checklist.deleteSubtask(
            confirmModal.categoryId,
            confirmModal.taskId,
            confirmModal.subtaskId,
          );
          setConfirmModal(null);
          pushToast(`Subtarefa “${confirmModal.name}” excluída.`);
        }}
      />

      <ImportCsvDialog
        open={importOpen}
        hasExistingData={checklist.hasData}
        fileName={csvPicker.fileName}
        previewError={preview.error}
        ready={preview.ready}
        onClose={closeImport}
        onChooseFile={csvPicker.openPicker}
        onConfirm={(mode) => {
          if (!csvPicker.content) return;
          const result = checklist.applyCsvImport(csvPicker.content, mode);
          if (!result.ok) {
            pushToast(result.error, "error");
            return;
          }
          closeImport();
          pushToast(
            mode === "replace"
              ? "Dados substituídos com sucesso."
              : "Dados importados e mesclados.",
          );
        }}
      />

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
