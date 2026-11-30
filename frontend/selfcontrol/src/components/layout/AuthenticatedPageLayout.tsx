"use client";

import type { ReactNode } from "react";
import AppSidebar, { type NavigationAttemptHandler, type SidebarItem } from "./AppSidebar";
import styles from "./AuthenticatedPageLayout.module.css";

export type { NavigationAttemptHandler } from "./AppSidebar";

type AuthenticatedPageLayoutProps = {
  activeItem: SidebarItem;
  mainVariant: "home" | "schedule" | "users" | "profile" | "settings";
  onLogoutError: (message: string) => void;
  onNavigationAttempt?: NavigationAttemptHandler;
  isBusy?: boolean;
  isContentInert?: boolean;
  children: ReactNode;
  overlays?: ReactNode;
};

export default function AuthenticatedPageLayout({
  activeItem,
  mainVariant,
  onLogoutError,
  onNavigationAttempt,
  isBusy = false,
  isContentInert = false,
  children,
  overlays,
}: AuthenticatedPageLayoutProps) {
  const mainVariantClass = mainVariant === "home"
    ? styles.homeMain
    : mainVariant === "schedule"
      ? styles.scheduleMain
      : mainVariant === "profile"
        ? styles.profileMain
        : mainVariant === "settings"
          ? styles.settingsMain
        : "";

  return (
    <div className={styles.layout}>
      <div className={styles.appContent} inert={isContentInert}>
        <AppSidebar
          activeItem={activeItem}
          onLogoutError={onLogoutError}
          onNavigationAttempt={onNavigationAttempt}
        />
        <main className={`${styles.main} ${mainVariantClass}`} aria-busy={isBusy}>
          {children}
        </main>
      </div>
      {overlays}
    </div>
  );
}
