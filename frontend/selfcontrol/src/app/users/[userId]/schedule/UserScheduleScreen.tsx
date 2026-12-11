"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AuthenticatedPageLayout from "@/components/layout/AuthenticatedPageLayout";
import Toast from "@/components/feedback/Toast";
import ButtonLink from "@/components/ui/buttons/ButtonLink";
import ScheduleDayList from "@/components/schedule/ScheduleDayList";
import ScheduleWorkspace from "@/components/schedule/ScheduleWorkspace";
import { apiGet } from "@/lib/apiClient";
import { DAY_OF_WEEK_COUNT, toDayName } from "@/lib/dayOfWeek";
import { sortTasksByStartTime } from "@/lib/scheduleTime";
import type { DaySchedule, Task } from "@/types/schedule";
import styles from "./user-schedule.module.css";

type UserScheduleScreenProps = {
  userId: string;
};

type AuthStatus = {
  authenticated: boolean;
};

type UserProfile = {
  username: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseAuthStatus(value: unknown): AuthStatus {
  if (!isRecord(value) || typeof value.authenticated !== "boolean") {
    throw new Error("ログイン状態を確認できませんでした。");
  }

  return { authenticated: value.authenticated };
}

function parseUserProfile(value: unknown): UserProfile {
  if (!isRecord(value) || typeof value.username !== "string") {
    throw new Error("ユーザー情報の応答を確認できませんでした。");
  }

  return { username: value.username };
}

function parseTask(value: unknown): Task {
  if (
    !isRecord(value)
    || typeof value.id !== "string"
    || typeof value.name !== "string"
    || typeof value.startTime !== "string"
    || typeof value.endTime !== "string"
    || typeof value.version !== "number"
  ) {
    throw new Error("予定データの応答を確認できませんでした。");
  }

  return {
    id: value.id,
    name: value.name,
    startTime: value.startTime,
    endTime: value.endTime,
    version: value.version,
  };
}

function emptyWeek(): DaySchedule[] {
  return Array.from({ length: DAY_OF_WEEK_COUNT }, (_, dayOfWeek) => ({
    dayOfWeek,
    title: "",
    tasks: [],
    version: 0,
  }));
}

function parseUserSchedule(value: unknown): DaySchedule[] {
  if (!isRecord(value) || !Array.isArray(value.daySchedules)) {
    throw new Error("スケジュールの応答を確認できませんでした。");
  }

  const schedules = new Map<number, DaySchedule>();
  for (const item of value.daySchedules) {
    if (
      !isRecord(item)
      || !Number.isInteger(item.dayOfWeek)
      || typeof item.dayOfWeek !== "number"
      || item.dayOfWeek < 0
      || item.dayOfWeek >= DAY_OF_WEEK_COUNT
      || !(typeof item.title === "string" || item.title === null)
      || !Array.isArray(item.tasks)
      || typeof item.version !== "number"
    ) {
      throw new Error("スケジュールの応答を確認できませんでした。");
    }

    const tasks = sortTasksByStartTime(item.tasks.map(parseTask));

    schedules.set(item.dayOfWeek, {
      dayOfWeek: item.dayOfWeek,
      title: item.title ?? "",
      tasks,
      version: item.version,
    });
  }

  return emptyWeek().map((emptyDay) => schedules.get(emptyDay.dayOfWeek) ?? emptyDay);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (error instanceof Error && /[\u3040-\u30ff\u3400-\u9fff]/.test(error.message)) {
    return error.message;
  }

  return "ユーザーのスケジュールを取得できませんでした。公開設定、またはユーザーの状態をご確認ください。";
}

export default function UserScheduleScreen({ userId }: UserScheduleScreenProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [days, setDays] = useState<DaySchedule[]>(emptyWeek);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadUserSchedule = async () => {
      setUsername("");
      setDays(emptyWeek());
      setSelectedDay(null);
      setHasLoadError(false);
      setIsLoading(true);

      try {
        const auth = parseAuthStatus(await apiGet("/api/auth/status"));
        if (cancelled) return;

        if (!auth.authenticated) {
          router.replace("/");
          return;
        }

        const [profileResponse, scheduleResponse] = await Promise.all([
          apiGet(`/api/users/${userId}/profile`),
          apiGet(`/api/users/${userId}/schedule`),
        ]);
        const profile = parseUserProfile(profileResponse);
        const schedules = parseUserSchedule(scheduleResponse);

        if (cancelled) return;
        setUsername(profile.username);
        setDays(schedules);
      } catch (error: unknown) {
        if (!cancelled) {
          setHasLoadError(true);
          setToast(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadUserSchedule();
    return () => {
      cancelled = true;
    };
  }, [router, userId]);

  const selectedSchedule = selectedDay === null
    ? undefined
    : days.find((day) => day.dayOfWeek === selectedDay);
  const selectedTasks = selectedSchedule?.tasks ?? [];
  const title = useMemo(() => {
    if (isLoading && !username) return "ユーザーのスケジュールを読み込み中です…";
    if (!username) return "ユーザースケジュール";
    if (selectedDay === null) return `${username}さんのスケジュール`;
    return `${username}さんの${toDayName(selectedDay)}の予定`;
  }, [isLoading, selectedDay, username]);
  const isLongTitle = title.length > 24;
  const isVeryLongTitle = title.length > 40;

  return (
    <AuthenticatedPageLayout
      activeItem="users"
      mainVariant="schedule"
      onLogoutError={setToast}
      isBusy={isLoading}
      overlays={<Toast message={toast} onClose={() => setToast(null)} />}
    >
      <ScheduleWorkspace
        title={title}
        titleSize={isVeryLongTitle ? "small" : isLongTitle ? "compact" : "normal"}
        tasks={selectedTasks}
        isLoading={isLoading}
        readOnlyTimeline
        timelineAriaLabel={selectedDay === null
          ? "曜日未選択の24時間タイムライン"
          : `${toDayName(selectedDay)}の24時間タイムライン`}
        tableAriaLabel={selectedDay === null
          ? "曜日未選択の予定表"
          : `${toDayName(selectedDay)}の予定表`}
        notice={(
          <>
            {isLoading && (
              <p className={styles.loadingMessage} role="status" aria-live="polite">
                スケジュールを読み込み中です…
              </p>
            )}

            {hasLoadError && !isLoading && (
              <div className={styles.errorMessage} role="status">
                ユーザーのスケジュールを表示できませんでした。下の「戻る」からプロフィールへ戻れます。
              </div>
            )}
          </>
        )}
        weekdayList={(
          <ScheduleDayList
            days={days}
            selectedDay={selectedDay}
            disabled={isLoading || hasLoadError}
            onSelect={setSelectedDay}
          />
        )}
        footer={(
          <>
            {hasLoadError && (
              <ButtonLink href="/users" variant="cancel" className={styles.listButton}>
                ユーザー一覧へ
              </ButtonLink>
            )}
            <ButtonLink href={`/users/${userId}`} variant="cancel" className={styles.backButton}>
              戻る
            </ButtonLink>
          </>
        )}
      />
    </AuthenticatedPageLayout>
  );
}
