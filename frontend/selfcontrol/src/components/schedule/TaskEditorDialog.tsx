"use client";

import { useEffect, useRef, type FormEventHandler, type KeyboardEvent, type MouseEvent } from "react";
import Button from "@/components/ui/buttons/Button";
import styles from "./TaskEditorDialog.module.css";

export type TaskDraft = {
  name: string;
  startTime: string;
  endTime: string;
};

type TaskEditorDialogProps = {
  mode: "create" | "edit";
  dayLabel: string;
  draft: TaskDraft;
  isSubmitting: boolean;
  onDraftChange: (draft: TaskDraft) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onDelete: () => void;
  onClose: () => void;
};

export default function TaskEditorDialog({
  mode,
  dayLabel,
  draft,
  isSubmitting,
  onDraftChange,
  onSubmit,
  onDelete,
  onClose,
}: TaskEditorDialogProps) {
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimeoutId = window.setTimeout(() => {
      dialogRef.current
        ?.querySelector<HTMLElement>("input:not(:disabled), button:not(:disabled)")
        ?.focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimeoutId);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  const handleOverlayClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !isSubmitting) onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      if (!isSubmitting) onClose();
      return;
    }

    if (event.key !== "Tab" || !dialogRef.current) return;

    const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
      "input:not(:disabled), button:not(:disabled), [tabindex]:not([tabindex='-1'])",
    ));
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className={styles.overlay} onClick={handleOverlayClick}>
      <section
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-dialog-title"
        ref={dialogRef}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <form className={styles.form} noValidate onSubmit={onSubmit}>
          <h2 className={styles.title} id="task-dialog-title">
            {mode === "create" ? "予定追加" : "予定編集"}（{dayLabel}）
          </h2>

          <div className={styles.formField}>
            <label className={styles.fieldLabel} htmlFor="schedule-task-name">タイトル</label>
            <input
              className={styles.textInput}
              id="schedule-task-name"
              name="name"
              type="text"
              maxLength={30}
              placeholder="タイトルを入力"
              autoComplete="off"
              value={draft.name}
              disabled={isSubmitting}
              onChange={(event) => onDraftChange({ ...draft, name: event.target.value })}
            />
          </div>

          <div className={styles.timeFields}>
            <div className={styles.formField}>
              <label className={styles.fieldLabel} htmlFor="schedule-task-start">開始時間</label>
              <input
                className={`${styles.textInput} ${styles.timeInput}`}
                id="schedule-task-start"
                name="startTime"
                type="time"
                step={60}
                value={draft.startTime}
                disabled={isSubmitting}
                onChange={(event) => onDraftChange({ ...draft, startTime: event.target.value })}
              />
            </div>
            <div className={styles.formField}>
              <label className={styles.fieldLabel} htmlFor="schedule-task-end">終了時間</label>
              <input
                className={`${styles.textInput} ${styles.timeInput}`}
                id="schedule-task-end"
                name="endTime"
                type="time"
                step={60}
                value={draft.endTime}
                disabled={isSubmitting}
                onChange={(event) => onDraftChange({ ...draft, endTime: event.target.value })}
              />
            </div>
          </div>

          <div className={styles.actions}>
            <Button
              className={`${styles.button} ${styles.primaryButton}`}
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              variant="primary"
            >
              {isSubmitting ? "保存中..." : mode === "create" ? "追加" : "編集"}
            </Button>
            {mode === "edit" && (
              <Button
                className={`${styles.button} ${styles.deleteButton}`}
                type="button"
                disabled={isSubmitting}
                onClick={onDelete}
                variant="danger"
              >
                {isSubmitting ? "処理中..." : "削除"}
              </Button>
            )}
            <Button
              className={`${styles.button} ${styles.cancelButton}`}
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              variant="cancel"
            >
              キャンセル
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
