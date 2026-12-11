"use client";

import { useEffect, useRef } from "react";
import Button from "@/components/ui/buttons/Button";
import styles from "./SaveConfirmDialog.module.css";

type SaveConfirmDialogProps = {
  title: string;
  isSaving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onDismiss: () => void;
};

export default function SaveConfirmDialog({
  title,
  isSaving,
  onConfirm,
  onCancel,
  onDismiss,
}: SaveConfirmDialogProps) {
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const dialog = dialogRef.current;
    dialog?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving) {
        event.preventDefault();
        onDismiss();
        return;
      }

      if (event.key !== "Tab" || !dialog) return;

      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ));
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [isSaving, onDismiss]);

  return (
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onDismiss();
      }}
    >
      <section
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-confirm-dialog-title"
        tabIndex={-1}
      >
        <h2 id="save-confirm-dialog-title">{title}</h2>

        <div className={styles.actions}>
          <Button
            type="button"
            className={styles.saveButton}
            disabled={isSaving}
            aria-busy={isSaving}
            onClick={onConfirm}
          >
            {isSaving ? "保存中…" : "保存"}
          </Button>
          <Button
            type="button"
            variant="cancel"
            className={styles.cancelButton}
            disabled={isSaving}
            onClick={onCancel}
          >
            キャンセル
          </Button>
        </div>
      </section>
    </div>
  );
}
