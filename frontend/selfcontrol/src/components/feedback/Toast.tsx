"use client";

import { useEffect, useRef } from "react";
import styles from "./Toast.module.css";

type ToastProps = {
  message: string | null;
  onClose: () => void;
  durationMs?: number;
};

export default function Toast({ message, onClose, durationMs = 5000 }: ToastProps) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (message === null) return;

    const timerId = window.setTimeout(() => onCloseRef.current(), durationMs);
    return () => window.clearTimeout(timerId);
  }, [durationMs, message]);

  if (message === null) return null;

  return (
    <div className={styles.toast} role="alert" aria-live="assertive">
      <p>{message}</p>
      <button
        className={styles.closeButton}
        type="button"
        aria-label="通知を閉じる"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
}
