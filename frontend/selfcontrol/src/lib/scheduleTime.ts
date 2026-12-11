import type { Task } from "@/types/schedule";

export type TimeParts = {
  hour: number;
  minute: number;
};

export function timeToMinutes(time: string): number {
  const [hourValue, minuteValue] = time.split(":");
  const hour = Number(hourValue);
  const minute = Number(minuteValue);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
  return Math.max(0, Math.min(24 * 60, hour * 60 + minute));
}

export function formatTime(time: string): string {
  const [hourValue, minuteValue] = time.split(":");
  const hour = Number(hourValue);
  const minute = Number(minuteValue);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return time;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function sortTasksByStartTime(tasks: readonly Task[]): Task[] {
  return [...tasks].sort(
    (first, second) => timeToMinutes(first.startTime) - timeToMinutes(second.startTime),
  );
}

export function parseTimeParts(time: string): TimeParts | null {
  const [hourValue, minuteValue] = time.split(":");
  const hour = Number(hourValue);
  const minute = Number(minuteValue);

  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  return { hour, minute };
}
