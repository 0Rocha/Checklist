"use client";

import { useRef, useState } from "react";
import { Modal } from "./Modal";

type ImportCsvDialogProps = {
  open: boolean;
  hasExistingData: boolean;
  onClose: () => void;
  onChooseFile: () => void;
  onConfirm: (mode: "merge" | "replace") => void;
  fileName?: string | null;
  previewError?: string | null;
  ready: boolean;
};

export function ImportCsvDialog({
  open,
  hasExistingData,
  onClose,
  onChooseFile,
  onConfirm,
  fileName,
  previewError,
  ready,
}: ImportCsvDialogProps) {
  return (
    <Modal
      open={open}
      title="Importar CSV"
      description="Selecione um arquivo no formato categoria,tarefa,concluida."
      onClose={onClose}
    >
      <div className="space-y-4">
        <button
          type="button"
          onClick={onChooseFile}
          className="w-full rounded-xl border border-dashed border-border bg-surface-muted px-4 py-6 text-sm font-medium text-fg transition hover:border-accent hover:bg-accent-muted hover:text-accent-fg"
        >
          {fileName ? `Arquivo: ${fileName}` : "Selecionar arquivo .csv"}
        </button>

        {previewError ? (
          <p className="rounded-xl border border-danger-border bg-danger-muted px-3 py-2 text-sm text-danger-fg">
            {previewError}
          </p>
        ) : null}

        {ready && !previewError ? (
          <div className="space-y-3">
            <p className="text-sm text-fg-muted">
              {hasExistingData
                ? "Já existem dados salvos. Como deseja importar?"
                : "Arquivo válido. Confirme a importação."}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-3 py-2 text-sm font-medium text-fg-muted transition hover:bg-surface-muted hover:text-fg"
              >
                Cancelar
              </button>
              {hasExistingData ? (
                <>
                  <button
                    type="button"
                    onClick={() => onConfirm("merge")}
                    className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-fg transition hover:bg-surface-muted"
                  >
                    Adicionar aos existentes
                  </button>
                  <button
                    type="button"
                    onClick={() => onConfirm("replace")}
                    className="rounded-xl bg-accent px-3 py-2 text-sm font-medium text-white transition hover:bg-accent-hover"
                  >
                    Substituir dados atuais
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onConfirm("replace")}
                  className="rounded-xl bg-accent px-3 py-2 text-sm font-medium text-white transition hover:bg-accent-hover"
                >
                  Importar
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3 py-2 text-sm font-medium text-fg-muted transition hover:bg-surface-muted hover:text-fg"
            >
              Fechar
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function useCsvFilePicker() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [content, setContent] = useState<string | null>(null);

  const openPicker = () => inputRef.current?.click();

  const reset = () => {
    setFileName(null);
    setContent(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept=".csv,text/csv"
      className="hidden"
      onChange={async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith(".csv")) {
          setFileName(file.name);
          setContent(null);
          return;
        }

        const text = await file.text();
        setFileName(file.name);
        setContent(text);
      }}
    />
  );

  return { input, openPicker, reset, fileName, content };
}
