"use client";

import { useId } from "react";
import styles from "./SettingsToggle.module.css";

type SettingsToggleProps = {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

export default function SettingsToggle({
  label,
  checked,
  disabled = false,
  onChange,
}: SettingsToggleProps) {
  const labelId = useId();

  return (
    <div className={styles.control}>
      <span className={styles.label} id={labelId}>{label}</span>
      <button
        className={styles.switch}
        type="button"
        role="switch"
        aria-labelledby={labelId}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span
          className={`${styles.track} ${checked ? styles.enabled : ""}`}
          aria-hidden="true"
        />
        <span className={`${styles.knob} ${checked ? styles.knobEnabled : ""}`} aria-hidden="true" />
      </button>
    </div>
  );
}
