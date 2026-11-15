"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthenticatedPageLayout from "@/components/layout/AuthenticatedPageLayout";
import ScheduleFrame from "@/components/schedule/ScheduleFrame";
import TaskTimeline from "@/components/schedule/TaskTimeline";
import Toast from "@/components/feedback/Toast";
import { apiGet } from "@/lib/apiClient";
import { toDayLabel } from "@/lib/dayOfWeek";
import type { DaySchedule } from "@/types/schedule";
import styles from "./home.module.css";

type AuthStatusResponse = {
  authenticated: boolean;
};

function timeToMinutes(time: string): number {
  const [hourValue, minuteValue] = time.split(":");
  const hour = Number(hourValue);
  const minute = Number(minuteValue);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
  return Math.max(0, Math.min(24 * 60, hour * 60 + minute));
}

function friendlyErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (error instanceof Error && /[\u3040-\u30ff\u3400-\u9fff]/.test(error.message)) {
    return error.message;
  }

  return "データを取得できませんでした。時間をおいて再度お試しください。";
}

export default function HomeScreen() {
  const [dayOfWeek, setDayOfWeek] = useState<number | null>(null);
  const [schedule, setSchedule] = useState<DaySchedule | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    const loadTodaySchedule = async () => {
      setIsLoading(true);
      const today = (new Date().getDay() + 6) % 7;
      setDayOfWeek(today);

      try {
        const auth = await apiGet("/api/auth/status") as AuthStatusResponse;

        if (cancelled) return;
        if (!auth.authenticated) {
          router.replace("/");
          return;
        }

        const response = await apiGet(`/api/schedules/${today}`) as DaySchedule;
        if (cancelled) return;

        const sortedTasks = [...(Array.isArray(response.tasks) ? response.tasks : [])]
          .sort((first, second) => timeToMinutes(first.startTime) - timeToMinutes(second.startTime));

        setSchedule({ ...response, tasks: sortedTasks });
      } catch (error: unknown) {
        if (!cancelled) {
          setHasLoadError(true);
          setToast(friendlyErrorMessage(error));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadTodaySchedule();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleLogoutError = (message: string) => setToast(message);

  return (
    <AuthenticatedPageLayout
      activeItem="home"
      mainVariant="home"
      onLogoutError={handleLogoutError}
      isBusy={isLoading}
    >
      <Toast message={toast} onClose={() => setToast(null)} />

      <h1 className={styles.title}>
        今日の予定（{dayOfWeek === null ? "　" : toDayLabel(dayOfWeek)}）
      </h1>

      <TaskTimeline tasks={schedule?.tasks ?? []} />

      <div className={styles.frameContainer}>
        <ScheduleFrame
          tasks={schedule?.tasks ?? []}
          isLoading={isLoading}
          ariaLabel="今日の予定一覧"
          statusMessage={isLoading
            ? "予定を読み込み中..."
            : schedule?.tasks.length
              ? undefined
              : hasLoadError
                ? "予定を表示できません。"
                : "今日の予定はありません"}
          statusMessageRole={isLoading || hasLoadError ? "status" : undefined}
        />
      </div>
    </AuthenticatedPageLayout>
  );
}
