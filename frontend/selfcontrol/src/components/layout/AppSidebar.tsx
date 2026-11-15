"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAlarmRefresh } from "@/components/alarm/AlarmProvider";
import { apiAuthPost } from "@/lib/apiClient";
import styles from "./AppSidebar.module.css";

export type SidebarItem = "home" | "schedule" | "users" | "profile" | "settings";

type AppSidebarProps = {
  activeItem: SidebarItem;
  onLogoutError: (message: string) => void;
};

const NAV_ITEMS: Array<{
  id: SidebarItem;
  label: string;
  href: string;
  icon: string;
  iconSize: number;
}> = [
  { id: "home", label: "ホーム", href: "/home", icon: "/icons/home/home.svg", iconSize: 51 },
  { id: "schedule", label: "スケジュール", href: "/schedule", icon: "/icons/home/calendar.svg", iconSize: 47 },
  { id: "users", label: "ユーザー一覧", href: "/users", icon: "/icons/home/user.svg", iconSize: 50 },
  { id: "profile", label: "プロフィール", href: "/setting/profile", icon: "/icons/home/profile.svg", iconSize: 50 },
  { id: "settings", label: "設定", href: "/setting", icon: "/icons/home/settings.svg", iconSize: 51 },
];

function getErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  return error instanceof Error
    ? error.message
    : "ログアウトに失敗しました。時間をおいて再度お試しください。";
}

export default function AppSidebar({ activeItem, onLogoutError }: AppSidebarProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();
  const { refreshAlarm } = useAlarmRefresh();

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await apiAuthPost("/api/auth/logout");
      refreshAlarm();
      router.replace("/");
    } catch (error: unknown) {
      onLogoutError(getErrorMessage(error));
      setIsLoggingOut(false);
    }
  };

  return (
    <aside className={styles.sidebar} aria-label="メインナビゲーション">
      <Link className={styles.brand} href="/home" aria-label="Self Control ホーム">
        Self Control
      </Link>

      <nav className={styles.navigation}>
        {NAV_ITEMS.map((item) => (
          <Link
            className={`${styles.navItem} ${activeItem === item.id ? styles.active : ""}`}
            href={item.href}
            key={item.id}
            aria-current={activeItem === item.id ? "page" : undefined}
          >
            <span className={styles.iconBox} aria-hidden="true">
              <Image
                className={styles.icon}
                src={item.icon}
                alt=""
                width={item.iconSize}
                height={item.iconSize}
                unoptimized
              />
            </span>
            <span className={styles.navLabel}>{item.label}</span>
          </Link>
        ))}

        <button
          className={styles.navItem}
          type="button"
          onClick={() => void handleLogout()}
          disabled={isLoggingOut}
          aria-busy={isLoggingOut}
        >
          <span className={styles.iconBox} aria-hidden="true">
            <Image
              className={styles.icon}
              src="/icons/home/logout.svg"
              alt=""
              width={48}
              height={48}
              unoptimized
            />
          </span>
          <span className={styles.navLabel}>
            {isLoggingOut ? "ログアウト中..." : "ログアウト"}
          </span>
        </button>
      </nav>

      <Image
        className={styles.sidebarDivider}
        src="/icons/home/sidebar-divider.svg"
        alt=""
        aria-hidden="true"
        width={939}
        height={5}
        unoptimized
      />
    </aside>
  );
}
