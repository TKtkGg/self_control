"use client";

import type { ReactNode } from "react";
import AppSidebar, { type SidebarItem } from "./AppSidebar";
import styles from "./AuthenticatedPageLayout.module.css";

type AuthenticatedPageLayoutProps = {
  activeItem: SidebarItem;
  mainVariant: "home" | "schedule" | "users";
  onLogoutError: (message: string) => void;
  isBusy?: boolean;
  isContentInert?: boolean;
  children: ReactNode;
  overlays?: ReactNode;
};

export default function AuthenticatedPageLayout({
  activeItem,
  mainVariant,
  onLogoutError,
  isBusy = false,
  isContentInert = false,
  children,
  overlays,
}: AuthenticatedPageLayoutProps) {
  const mainVariantClass = mainVariant === "home"
    ? styles.homeMain
    : mainVariant === "schedule"
      ? styles.scheduleMain
      : "";

  return (
    <div className={styles.layout}>
      <div className={styles.appContent} inert={isContentInert}>
        <AppSidebar activeItem={activeItem} onLogoutError={onLogoutError} />
        <main className={`${styles.main} ${mainVariantClass}`} aria-busy={isBusy}>
          {children}
        </main>
      </div>
      {overlays}
    </div>
  );
}
