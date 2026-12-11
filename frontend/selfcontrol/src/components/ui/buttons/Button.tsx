import type { ButtonHTMLAttributes } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "cancel" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

export default function Button({
  children,
  className,
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  const combinedClassName = [styles.button, styles[variant], className]
    .filter(Boolean)
    .join(" ");

  return (
    <button className={combinedClassName} type={type} {...props}>
      {children}
    </button>
  );
}
