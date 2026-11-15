import type { ReactNode } from "react";
import { Zen_Kaku_Gothic_New } from "next/font/google";
import styles from "./AuthPageLayout.module.css";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

type AuthPageLayoutProps = {
  variant: "login" | "signup";
  panelTitle: string;
  children: ReactNode;
};

export default function AuthPageLayout({
  variant,
  panelTitle,
  children,
}: AuthPageLayoutProps) {
  const titleId = `${variant}-title`;
  const panelClass = variant === "login" ? styles.loginPanel : styles.signupPanel;
  const panelTitleClass = variant === "login"
    ? styles.loginPanelTitle
    : styles.signupPanelTitle;

  return (
    <main className={`${styles.page} ${zenKakuGothicNew.className}`}>
      <h1 className={styles.appTitle}>Self Control</h1>

      <section className={`${styles.panel} ${panelClass}`} aria-labelledby={titleId}>
        <h2 className={`${styles.panelTitle} ${panelTitleClass}`} id={titleId}>
          {panelTitle}
        </h2>
        {children}
      </section>
    </main>
  );
}
