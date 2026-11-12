"use client";

import { useEffect, useState, type CSSProperties, type FocusEvent, type MouseEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import AppSidebar from "@/components/AppSidebar";
import { apiGet } from "@/lib/apiClient";
import { toDayLabel } from "@/lib/dayOfWeek";
import type { DaySchedule, Task } from "@/types/schedule";
import styles from "./home.module.css";

type AuthStatusResponse = {
  authenticated: boolean;
};

type TooltipState = {
  task: Task;
  left: number;
  top: number;
} | null;

const MARKERS = ["0:00", "6:00", "12:00", "18:00", "24:00"];

function timeToMinutes(time: string): number {
  const [hourValue, minuteValue] = time.split(":");
  const hour = Number(hourValue);
  const minute = Number(minuteValue);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
  return Math.max(0, Math.min(24 * 60, hour * 60 + minute));
}

function formatTime(time: string): string {
  const [hourValue, minuteValue] = time.split(":");
  const hour = Number(hourValue);
  const minute = Number(minuteValue);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return time;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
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

function getTooltipPosition(clientX: number, clientY: number) {
  const tooltipWidth = 280;
  const tooltipHeight = 108;
  const left = Math.max(
    12,
    Math.min(clientX + 14, window.innerWidth - tooltipWidth - 12),
  );
  const preferredTop = clientY + 14;
  const top = preferredTop + tooltipHeight > window.innerHeight
    ? Math.max(8, clientY - tooltipHeight - 14)
    : preferredTop;

  return { left, top };
}

export default function HomeScreen() {
  const [dayOfWeek, setDayOfWeek] = useState<number | null>(null);
  const [schedule, setSchedule] = useState<DaySchedule | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState>(null);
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

  useEffect(() => {
    if (!toast) return;

    const timerId = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timerId);
  }, [toast]);

  const showTooltipAt = (task: Task, clientX: number, clientY: number) => {
    setTooltip({ task, ...getTooltipPosition(clientX, clientY) });
  };

  const showTooltipFromMouse = (task: Task, event: MouseEvent<HTMLButtonElement>) => {
    showTooltipAt(task, event.clientX, event.clientY);
  };

  const showTooltipFromFocus = (task: Task, event: FocusEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    showTooltipAt(task, bounds.right, bounds.top);
  };

  const clearTooltipForTask = (task: Task) => {
    setTooltip((current) => current?.task.id === task.id ? null : current);
  };

  const handleLogoutError = (message: string) => setToast(message);

  return (
    <div className={styles.layout} onClick={() => setTooltip(null)}>
      <AppSidebar activeItem="home" onLogoutError={handleLogoutError} />

      <main className={styles.main} aria-busy={isLoading}>
        {toast && (
          <div className={styles.toast} role="alert" aria-live="assertive">
            <p>{toast}</p>
            <button
              className={styles.toastClose}
              type="button"
              aria-label="通知を閉じる"
              onClick={() => setToast(null)}
            >
              ×
            </button>
          </div>
        )}

        <h1 className={styles.title}>
          今日の予定（{dayOfWeek === null ? "　" : toDayLabel(dayOfWeek)}）
        </h1>

        <section className={styles.timelineSection} aria-label="24時間の予定タイムライン">
          <div className={styles.timeline}>
            {schedule?.tasks.map((task) => {
              const start = timeToMinutes(task.startTime);
              const end = timeToMinutes(task.endTime);
              const width = Math.max(0, end - start);
              if (width === 0) return null;

              const style: CSSProperties = {
                left: `${(start / (24 * 60)) * 100}%`,
                width: `${(width / (24 * 60)) * 100}%`,
              };

              return (
                <button
                  key={task.id}
                  className={styles.timelineTask}
                  type="button"
                  style={style}
                  aria-label={`${task.name}、${formatTime(task.startTime)}から${formatTime(task.endTime)}`}
                  aria-describedby={tooltip?.task.id === task.id ? "home-task-tooltip" : undefined}
                  onMouseEnter={(event) => showTooltipFromMouse(task, event)}
                  onMouseMove={(event) => showTooltipFromMouse(task, event)}
                  onMouseLeave={() => clearTooltipForTask(task)}
                  onFocus={(event) => showTooltipFromFocus(task, event)}
                  onBlur={() => clearTooltipForTask(task)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") clearTooltipForTask(task);
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (event.detail === 0) {
                      const bounds = event.currentTarget.getBoundingClientRect();
                      showTooltipAt(task, bounds.right, bounds.top);
                    } else {
                      showTooltipFromMouse(task, event);
                    }
                  }}
                />
              );
            })}
          </div>

          <div className={styles.timeMarkers} aria-hidden="true">
            {MARKERS.map((marker) => <span key={marker}>{marker}</span>)}
          </div>
        </section>

        <section
          className={`${styles.scheduleTable} ${isLoading ? styles.loadingTable : ""}`}
          aria-label="今日の予定一覧"
          aria-busy={isLoading}
        >
          {isLoading ? (
            <p className={`${styles.tableMessage} ${styles.loadingMessage}`} role="status">
              予定を読み込み中...
            </p>
          ) : schedule?.tasks.length ? (
            <div className={styles.tableRows} role="table" aria-label="今日の予定">
              {schedule.tasks.map((task, index) => (
                <div className={styles.tableRow} role="row" key={task.id}>
                  <div className={styles.taskName} role="cell">{task.name}</div>
                  <div className={styles.taskTime} role="cell">
                    {formatTime(task.startTime)} ~ {formatTime(task.endTime)}
                  </div>
                  {index < schedule.tasks.length - 1 && (
                    <Image
                      className={styles.horizontalDivider}
                      src="/icons/home/table-divider-horizontal.svg"
                      alt=""
                      aria-hidden="true"
                      width={596}
                      height={5}
                      unoptimized
                    />
                  )}
                </div>
              ))}
              <Image
                className={styles.verticalDivider}
                src="/icons/home/table-divider-vertical.svg"
                alt=""
                aria-hidden="true"
                width={481}
                height={5}
                unoptimized
              />
            </div>
          ) : (
            <p className={styles.tableMessage} role={hasLoadError ? "status" : undefined}>
              {hasLoadError ? "予定を表示できません。" : "今日の予定はありません"}
            </p>
          )}
        </section>

        {tooltip && (
          <div
            className={styles.tooltip}
            id="home-task-tooltip"
            role="tooltip"
            style={{ left: tooltip.left, top: tooltip.top }}
          >
            <strong>{tooltip.task.name}</strong>
            <span>{formatTime(tooltip.task.startTime)} ~ {formatTime(tooltip.task.endTime)}</span>
          </div>
        )}
      </main>
    </div>
  );
}
