import Link from "next/link";
import type { ComponentProps } from "react";
import type { ButtonVariant } from "./Button";
import styles from "./Button.module.css";

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
};

export default function ButtonLink({
  children,
  className,
  variant = "primary",
  ...props
}: ButtonLinkProps) {
  const combinedClassName = [styles.button, styles[variant], className]
    .filter(Boolean)
    .join(" ");

  return (
    <Link className={combinedClassName} {...props}>
      {children}
    </Link>
  );
}
