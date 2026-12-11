import { useId, type ReactNode } from "react";
import styles from "./ProfileField.module.css";

type ProfileFieldProps = {
  label: string;
  children: ReactNode;
  variant: "single" | "multiline";
  htmlFor?: string;
};

export default function ProfileField({
  label,
  children,
  variant,
  htmlFor,
}: ProfileFieldProps) {
  const labelId = useId();
  const contentClassName = [
    styles.content,
    variant === "single" ? styles.single : styles.multiline,
  ].join(" ");

  return (
    <section className={styles.field} aria-labelledby={labelId}>
      {htmlFor ? (
        <label className={styles.label} id={labelId} htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <h2 className={styles.label} id={labelId}>
          {label}
        </h2>
      )}
      <div className={contentClassName}>{children}</div>
    </section>
  );
}
