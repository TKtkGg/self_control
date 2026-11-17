"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import styles from "./ScheduleDayRow.module.css";

type ScheduleDayRowProps = {
  dayName: string;
  shortLabel: string;
  title: string;
  isSelected: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  titleDraft?: string;
  isEditing?: boolean;
  isSaving?: boolean;
  isEditButtonDisabled?: boolean;
  onSelect: () => void;
  onStartEditing?: () => void;
  onTitleDraftChange?: (value: string) => void;
  onSave?: () => void;
  onCancelEditing?: () => void;
};

export default function ScheduleDayRow({
  dayName,
  shortLabel,
  title,
  isSelected,
  readOnly = false,
  disabled = false,
  titleDraft = "",
  isEditing = false,
  isSaving = false,
  isEditButtonDisabled = false,
  onSelect,
  onStartEditing,
  onTitleDraftChange,
  onSave,
  onCancelEditing,
}: ScheduleDayRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const skipNextBlurRef = useRef(false);

  useEffect(() => {
    if (!isEditing) return;

    skipNextBlurRef.current = false;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [isEditing]);

  const handleInputBlur = () => {
    if (skipNextBlurRef.current) {
      skipNextBlurRef.current = false;
      return;
    }

    onSave?.();
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.blur();
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      skipNextBlurRef.current = true;
      onCancelEditing?.();
    }
  };

  const handleDoubleClick = () => {
    if (readOnly || window.matchMedia("(max-width: 760px)").matches) return;
    onStartEditing?.();
  };

  return (
    <div
      className={`${styles.dayRow} ${isSelected ? styles.dayRowSelected : ""} ${readOnly ? styles.dayRowReadOnly : ""}`}
      role="listitem"
    >
      {!readOnly && isEditing ? (
        <div className={styles.dayTitleEditor}>
          <input
            ref={inputRef}
            className={styles.dayTitleInput}
            type="text"
            maxLength={30}
            aria-label={`${dayName}のタイトル`}
            value={titleDraft}
            disabled={isSaving}
            onChange={(event) => onTitleDraftChange?.(event.target.value)}
            onBlur={handleInputBlur}
            onKeyDown={handleInputKeyDown}
          />
          <span className={styles.daySuffix}>（{shortLabel}）</span>
        </div>
      ) : (
        <button
          className={styles.daySelector}
          type="button"
          aria-pressed={isSelected}
          aria-label={readOnly
            ? `${title}（${shortLabel}）、${dayName}を選択`
            : `${title}（${shortLabel}）を選択`}
          disabled={disabled}
          onClick={onSelect}
          onDoubleClick={readOnly ? undefined : handleDoubleClick}
        >
          <span className={styles.dayTitleText}>{title}</span>
          <span className={styles.daySuffix}>（{shortLabel}）</span>
        </button>
      )}

      {!readOnly && (
        <button
          className={styles.mobileTitleEdit}
          type="button"
          aria-label={`${dayName}のタイトルを編集`}
          title="タイトルを編集"
          disabled={isEditButtonDisabled || isEditing}
          onClick={onStartEditing}
        >
          <span aria-hidden="true">✎</span>
        </button>
      )}
    </div>
  );
}
