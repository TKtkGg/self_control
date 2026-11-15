"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import AppSidebar from "@/components/AppSidebar";
import { useAlarmRefresh } from "@/components/AlarmProvider";
import TaskTimeline from "@/components/TaskTimeline";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/apiClient";
import { toDayLabel } from "@/lib/dayOfWeek";
import type { DaySchedule, Task } from "@/types/schedule";
import styles from "./schedule.module.css";

type AuthStatusResponse = {
  authenticated: boolean;
};

type UserScheduleResponse = {
  daySchedules?: DaySchedule[];
};

type TaskDraft = {
  name: string;
  startTime: string;
  endTime: string;
};

type ScheduleModal =
  | { mode: "create"; dayOfWeek: number }
  | { mode: "edit"; dayOfWeek: number; task: Task }
  | null;

const WEEKDAYS = ["月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日", "日曜日"];
const EMPTY_DRAFT: TaskDraft = { name: "", startTime: "00:00", endTime: "00:00" };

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

function sortSchedules(schedules: DaySchedule[] | undefined): DaySchedule[] {
  if (!Array.isArray(schedules)) return [];

  return schedules.map((schedule) => ({
    ...schedule,
    tasks: [...(Array.isArray(schedule.tasks) ? schedule.tasks : [])].sort(
      (first, second) => timeToMinutes(first.startTime) - timeToMinutes(second.startTime),
    ),
  }));
}

async function requestSchedules(): Promise<DaySchedule[]> {
  const response = await apiGet("/api/schedules") as UserScheduleResponse;
  return sortSchedules(response.daySchedules);
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (error instanceof Error) {
    if (/Start time|overlap/i.test(error.message)) {
      return "開始時間は終了時間より前にし、予定が重複しない時間を選んでください。";
    }
    if (/changed|version|reload/i.test(error.message)) {
      return "ほかの操作で内容が更新されました。最新の予定を読み込み直してください。";
    }
    if (/not found/i.test(error.message)) {
      return "対象の予定が見つかりません。最新の予定を読み込み直してください。";
    }
    if (/[\u3040-\u30ff\u3400-\u9fff]/.test(error.message)) {
      return error.message;
    }
  }

  return fallback;
}

function splitTime(time: string) {
  const [hourValue, minuteValue] = time.split(":");
  const hour = Number(hourValue);
  const minute = Number(minuteValue);

  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  return { hour, minute };
}

export default function ScheduleScreen() {
  const [days, setDays] = useState<DaySchedule[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<ScheduleModal>(null);
  const [taskDraft, setTaskDraft] = useState<TaskDraft>(EMPTY_DRAFT);
  const [isTaskSubmitting, setIsTaskSubmitting] = useState(false);
  const [editingTitleDay, setEditingTitleDay] = useState<number | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [isTitleSaving, setIsTitleSaving] = useState<number | null>(null);

  const router = useRouter();
  const { refreshAlarm } = useAlarmRefresh();
  const titleInputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const originalTitleRef = useRef("");
  const ignoreTitleBlurRef = useRef(new Set<number>());
  const titleRequestsRef = useRef(new Set<number>());
  const taskRequestRef = useRef(false);

  const reloadSchedules = useCallback(async () => {
    const latestSchedules = await requestSchedules();
    setDays(latestSchedules);
  }, []);

  useEffect(() => {
    let isActive = true;

    const loadSchedules = async () => {
      setIsLoading(true);

      try {
        const auth = await apiGet("/api/auth/status") as AuthStatusResponse;
        if (!isActive) return;

        if (!auth.authenticated) {
          router.replace("/");
          return;
        }

        const schedules = await requestSchedules();
        if (isActive) setDays(schedules);
      } catch (error: unknown) {
        if (isActive) {
          setToast(getErrorMessage(error, "予定を取得できませんでした。"));
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    void loadSchedules();

    return () => {
      isActive = false;
    };
  }, [router]);

  useEffect(() => {
    if (!toast) return;

    const timeoutId = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  useEffect(() => {
    if (editingTitleDay === null) return;
    titleInputRef.current?.focus();
    titleInputRef.current?.select();
  }, [editingTitleDay]);

  useEffect(() => {
    if (!modal) return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimeoutId = window.setTimeout(() => {
      modalRef.current?.querySelector<HTMLElement>("input:not(:disabled), button:not(:disabled)")?.focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimeoutId);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [modal]);

  const selectedSchedule = selectedDay === null
    ? undefined
    : days.find((schedule) => schedule.dayOfWeek === selectedDay);
  const selectedTasks = selectedSchedule?.tasks ?? [];
  const displayRowCount = Math.max(7, selectedTasks.length);

  const showToast = (message: string) => setToast(message);

  const refreshAfterMutation = async () => {
    try {
      await reloadSchedules();
    } catch {
      showToast("変更は保存されましたが、予定一覧を更新できませんでした。画面を再読み込みしてください。");
    }
  };

  const handleLogoutError = (message: string) => showToast(message);

  const startTitleEditing = (dayOfWeek: number) => {
    if (isTitleSaving !== null || titleRequestsRef.current.size > 0) return;
    const schedule = days.find((item) => item.dayOfWeek === dayOfWeek);
    if (!schedule) {
      showToast("曜日の情報を取得できませんでした。時間をおいて再度お試しください。");
      return;
    }

    ignoreTitleBlurRef.current.delete(dayOfWeek);
    originalTitleRef.current = schedule.title ?? "";
    setTitleDraft(schedule.title ?? "");
    setSelectedDay(dayOfWeek);
    setEditingTitleDay(dayOfWeek);
  };

  const cancelTitleEditing = (dayOfWeek: number) => {
    ignoreTitleBlurRef.current.add(dayOfWeek);
    setTitleDraft(originalTitleRef.current);
    setEditingTitleDay(null);
    window.setTimeout(() => ignoreTitleBlurRef.current.delete(dayOfWeek), 0);
  };

  const saveTitle = async (dayOfWeek: number) => {
    if (titleRequestsRef.current.has(dayOfWeek)) return;

    const schedule = days.find((item) => item.dayOfWeek === dayOfWeek);
    if (!schedule || typeof schedule.version !== "number") {
      setEditingTitleDay(null);
      showToast("タイトルを保存できませんでした。曜日データを再取得してください。");
      return;
    }

    const title = titleDraft.trim();
    if (title === (schedule.title ?? "")) {
      setEditingTitleDay(null);
      return;
    }

    titleRequestsRef.current.add(dayOfWeek);
    setIsTitleSaving(dayOfWeek);
    setEditingTitleDay(null);

    try {
      await apiPatch(`/api/schedules/${dayOfWeek}`, {
        title,
        expectedVersion: schedule.version,
      });

      setDays((currentDays) => currentDays.map((item) => (
        item.dayOfWeek === dayOfWeek ? { ...item, title } : item
      )));
      await refreshAfterMutation();
    } catch (error: unknown) {
      showToast(getErrorMessage(error, "タイトルを保存できませんでした。"));
      setEditingTitleDay(dayOfWeek);
    } finally {
      titleRequestsRef.current.delete(dayOfWeek);
      setIsTitleSaving(null);
    }
  };

  const openCreateModal = (dayOfWeek: number) => {
    setTaskDraft({ ...EMPTY_DRAFT });
    setModal({ mode: "create", dayOfWeek });
  };

  const openEditModal = (dayOfWeek: number, task: Task) => {
    setTaskDraft({
      name: task.name,
      startTime: formatTime(task.startTime),
      endTime: formatTime(task.endTime),
    });
    setModal({ mode: "edit", dayOfWeek, task });
  };

  const closeModal = () => {
    if (isTaskSubmitting) return;
    setModal(null);
    setTaskDraft({ ...EMPTY_DRAFT });
  };

  const validateTaskDraft = (): { start: { hour: number; minute: number }; end: { hour: number; minute: number } } | null => {
    if (!taskDraft.name.trim()) {
      showToast("予定のタイトルを入力してください。");
      return null;
    }

    const start = splitTime(taskDraft.startTime);
    const end = splitTime(taskDraft.endTime);
    if (!start || !end) {
      showToast("開始時間と終了時間を入力してください。");
      return null;
    }

    if (start.hour < 0 || start.hour > 23 || start.minute < 0 || start.minute > 59
      || end.hour < 0 || end.hour > 23 || end.minute < 0 || end.minute > 59) {
      showToast("開始時間と終了時間を確認してください。");
      return null;
    }

    if (start.hour * 60 + start.minute >= end.hour * 60 + end.minute) {
      showToast("終了時間は開始時間より後にしてください。");
      return null;
    }

    return { start, end };
  };

  const handleTaskSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!modal || taskRequestRef.current) return;

    const times = validateTaskDraft();
    if (!times) return;

    taskRequestRef.current = true;
    setIsTaskSubmitting(true);

    try {
      if (modal.mode === "create") {
        await apiPost("/api/tasks", {
          dayOfWeek: modal.dayOfWeek,
          name: taskDraft.name.trim(),
          startHour: times.start.hour,
          startMinute: times.start.minute,
          endHour: times.end.hour,
          endMinute: times.end.minute,
        });
      } else {
        await apiPatch(`/api/tasks/${modal.task.id}`, {
          name: taskDraft.name.trim(),
          startHour: times.start.hour,
          startMinute: times.start.minute,
          endHour: times.end.hour,
          endMinute: times.end.minute,
          expectedVersion: modal.task.version,
        });
      }

      setModal(null);
      setTaskDraft({ ...EMPTY_DRAFT });
      refreshAlarm();
      await refreshAfterMutation();
    } catch (error: unknown) {
      showToast(getErrorMessage(error, "予定を保存できませんでした。"));
    } finally {
      taskRequestRef.current = false;
      setIsTaskSubmitting(false);
    }
  };

  const handleTaskDelete = async () => {
    if (!modal || modal.mode !== "edit" || taskRequestRef.current) return;

    taskRequestRef.current = true;
    setIsTaskSubmitting(true);

    try {
      await apiDelete(`/api/tasks/${modal.task.id}`);
      setModal(null);
      setTaskDraft({ ...EMPTY_DRAFT });
      refreshAlarm();
      await refreshAfterMutation();
    } catch (error: unknown) {
      showToast(getErrorMessage(error, "予定を削除できませんでした。"));
    } finally {
      taskRequestRef.current = false;
      setIsTaskSubmitting(false);
    }
  };

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      if (!isTaskSubmitting) closeModal();
      return;
    }

    if (event.key !== "Tab" || !modalRef.current) return;
    const focusable = Array.from(modalRef.current.querySelectorAll<HTMLElement>(
      "input:not(:disabled), button:not(:disabled), [tabindex]:not([tabindex='-1'])",
    ));
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const renderWeekday = (dayOfWeek: number) => {
    const schedule = days.find((item) => item.dayOfWeek === dayOfWeek);
    const shortLabel = toDayLabel(dayOfWeek);
    const displayTitle = schedule?.title?.trim() || "タイトル";
    const isSelected = selectedDay === dayOfWeek;
    const isEditing = editingTitleDay === dayOfWeek;

    return (
      <div
        className={`${styles.dayRow} ${isSelected ? styles.dayRowSelected : ""}`}
        role="listitem"
        key={dayOfWeek}
      >
        {isEditing ? (
          <div className={styles.dayTitleEditor}>
            <input
              ref={titleInputRef}
              className={styles.dayTitleInput}
              type="text"
              maxLength={30}
              aria-label={`${WEEKDAYS[dayOfWeek]}のタイトル`}
              value={titleDraft}
              disabled={isTitleSaving === dayOfWeek}
              onChange={(event) => setTitleDraft(event.target.value)}
              onBlur={() => {
                if (ignoreTitleBlurRef.current.delete(dayOfWeek)) return;
                void saveTitle(dayOfWeek);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  cancelTitleEditing(dayOfWeek);
                }
              }}
            />
            <span className={styles.daySuffix}>（{shortLabel}）</span>
          </div>
        ) : (
          <button
            className={styles.daySelector}
            type="button"
            aria-pressed={isSelected}
            aria-label={`${displayTitle}（${shortLabel}）を選択`}
            onClick={() => setSelectedDay(dayOfWeek)}
            onDoubleClick={() => {
              if (window.matchMedia("(max-width: 760px)").matches) return;
              startTitleEditing(dayOfWeek);
            }}
          >
            <span className={styles.dayTitleText}>{displayTitle}</span>
            <span className={styles.daySuffix}>（{shortLabel}）</span>
          </button>
        )}

        <button
          className={styles.mobileTitleEdit}
          type="button"
          aria-label={`${WEEKDAYS[dayOfWeek]}のタイトルを編集`}
          title="タイトルを編集"
          disabled={!schedule || isTitleSaving !== null || isEditing}
          onClick={() => startTitleEditing(dayOfWeek)}
        >
          <span aria-hidden="true">✎</span>
        </button>
      </div>
    );
  };

  const handleOverlayClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) closeModal();
  };

  return (
    <div className={styles.layout}>
      <div className={styles.appContent} inert={modal !== null}>
        <AppSidebar activeItem="schedule" onLogoutError={handleLogoutError} />

        <main className={styles.main} aria-busy={isLoading}>
          <h1 className={styles.title}>
            {selectedDay === null ? "曜日を選択してください" : `${WEEKDAYS[selectedDay]}の予定`}
          </h1>

          <TaskTimeline tasks={selectedTasks} />

          <div className={styles.scheduleArea}>
            <div className={styles.weekdayList} role="list" aria-label="曜日を選択">
              {WEEKDAYS.map((_, dayOfWeek) => renderWeekday(dayOfWeek))}
            </div>

            <section className={styles.tableColumn} aria-label="選択した曜日の予定">
              <div className={styles.tableFrame} aria-busy={isLoading}>
                <table className={styles.taskTable}>
                  <tbody>
                    {Array.from({ length: displayRowCount }, (_, index) => {
                      const task = selectedTasks[index];
                      return (
                        <tr key={task?.id ?? `empty-row-${index}`}>
                          <td>
                            {task && (
                              <button
                                className={styles.taskNameButton}
                                type="button"
                                onClick={() => selectedDay !== null && openEditModal(selectedDay, task)}
                                aria-label={`${task.name}、${formatTime(task.startTime)}から${formatTime(task.endTime)}を編集`}
                              >
                                {task.name}
                              </button>
                            )}
                          </td>
                          <td>
                            {task && (
                              <span className={styles.taskTime}>
                                {formatTime(task.startTime)} ~ {formatTime(task.endTime)}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {selectedDay !== null && (
                <button
                  className={styles.addButton}
                  type="button"
                  aria-label={`${toDayLabel(selectedDay)}曜日に予定を追加`}
                  disabled={!selectedSchedule || isLoading}
                  onClick={() => openCreateModal(selectedDay)}
                >
                  <span aria-hidden="true">+</span>
                </button>
              )}
            </section>
          </div>
        </main>
      </div>

      {modal && (
        <div className={styles.modalOverlay} onClick={handleOverlayClick}>
          <section
            className={styles.taskDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-dialog-title"
            ref={modalRef}
            tabIndex={-1}
            onKeyDown={handleDialogKeyDown}
          >
            <form className={styles.taskForm} noValidate onSubmit={handleTaskSubmit}>
              <h2 className={styles.dialogTitle} id="task-dialog-title">
                {modal.mode === "create" ? "予定追加" : "予定編集"}（{toDayLabel(modal.dayOfWeek)}）
              </h2>

              <div className={styles.formField}>
                <label className={styles.fieldLabel} htmlFor="schedule-task-name">タイトル</label>
                <input
                  className={styles.textInput}
                  id="schedule-task-name"
                  name="name"
                  type="text"
                  maxLength={30}
                  placeholder="タイトルを入力"
                  autoComplete="off"
                  value={taskDraft.name}
                  disabled={isTaskSubmitting}
                  onChange={(event) => setTaskDraft((draft) => ({ ...draft, name: event.target.value }))}
                />
              </div>

              <div className={styles.timeFields}>
                <div className={styles.formField}>
                  <label className={styles.fieldLabel} htmlFor="schedule-task-start">開始時間</label>
                  <input
                    className={`${styles.textInput} ${styles.timeInput}`}
                    id="schedule-task-start"
                    name="startTime"
                    type="time"
                    step={60}
                    value={taskDraft.startTime}
                    disabled={isTaskSubmitting}
                    onChange={(event) => setTaskDraft((draft) => ({ ...draft, startTime: event.target.value }))}
                  />
                </div>
                <div className={styles.formField}>
                  <label className={styles.fieldLabel} htmlFor="schedule-task-end">終了時間</label>
                  <input
                    className={`${styles.textInput} ${styles.timeInput}`}
                    id="schedule-task-end"
                    name="endTime"
                    type="time"
                    step={60}
                    value={taskDraft.endTime}
                    disabled={isTaskSubmitting}
                    onChange={(event) => setTaskDraft((draft) => ({ ...draft, endTime: event.target.value }))}
                  />
                </div>
              </div>

              <div className={styles.dialogActions}>
                <button
                  className={`${styles.dialogButton} ${styles.primaryButton}`}
                  type="submit"
                  disabled={isTaskSubmitting}
                  aria-busy={isTaskSubmitting}
                >
                  {isTaskSubmitting ? "保存中..." : modal.mode === "create" ? "追加" : "編集"}
                </button>
                {modal.mode === "edit" && (
                  <button
                    className={`${styles.dialogButton} ${styles.deleteButton}`}
                    type="button"
                    disabled={isTaskSubmitting}
                    onClick={() => void handleTaskDelete()}
                  >
                    {isTaskSubmitting ? "処理中..." : "削除"}
                  </button>
                )}
                <button
                  className={`${styles.dialogButton} ${styles.cancelButton}`}
                  type="button"
                  disabled={isTaskSubmitting}
                  onClick={closeModal}
                >
                  キャンセル
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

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
    </div>
  );
}
