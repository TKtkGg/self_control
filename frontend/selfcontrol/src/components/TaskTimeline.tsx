"use client";

import { useEffect, useId, useState, type CSSProperties, type FocusEvent, type MouseEvent } from "react";
import type { Task } from "@/types/schedule";
import styles from "./TaskTimeline.module.css";

type TaskTimelineProps = {
  tasks: Task[];
  ariaLabel?: string;
};

type TooltipState = {
  task: Task;
  left: number;
  top: number;
} | null;

const TIME_MARKERS = ["0:00", "6:00", "12:00", "18:00", "24:00"];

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

function getTooltipPosition(clientX: number, clientY: number) {
  const tooltipWidth = Math.min(280, window.innerWidth - 24);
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

export default function TaskTimeline({
  tasks,
  ariaLabel = "24時間の予定タイムライン",
}: TaskTimelineProps) {
  const [tooltip, setTooltip] = useState<TooltipState>(null);
  const tooltipId = `${useId()}-task-tooltip`;

  useEffect(() => {
    if (!tooltip) return;

    const closeWhenAnotherLocationIsPressed = (event: PointerEvent) => {
      const target = event.target;
      const taskButton = target instanceof Element
        ? target.closest<HTMLElement>("[data-timeline-task]")
        : null;

      if (taskButton?.dataset.timelineTask !== tooltip.task.id) {
        setTooltip(null);
      }
    };

    document.addEventListener("pointerdown", closeWhenAnotherLocationIsPressed);
    return () => {
      document.removeEventListener("pointerdown", closeWhenAnotherLocationIsPressed);
    };
  }, [tooltip]);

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

  return (
    <section className={styles.timelineSection} aria-label={ariaLabel}>
      <div className={styles.timeline}>
        {tasks.map((task) => {
          const start = timeToMinutes(task.startTime);
          const end = timeToMinutes(task.endTime);
          const duration = Math.max(0, end - start);
          if (duration === 0) return null;

          const style: CSSProperties = {
            left: `${(start / (24 * 60)) * 100}%`,
            width: `${(duration / (24 * 60)) * 100}%`,
          };

          return (
            <button
              key={task.id}
              className={styles.timelineTask}
              type="button"
              style={style}
              data-timeline-task={task.id}
              aria-label={`${task.name}、${formatTime(task.startTime)}から${formatTime(task.endTime)}`}
              aria-describedby={tooltip?.task.id === task.id ? tooltipId : undefined}
              onMouseEnter={(event) => showTooltipFromMouse(task, event)}
              onMouseMove={(event) => showTooltipFromMouse(task, event)}
              onMouseLeave={() => clearTooltipForTask(task)}
              onFocus={(event) => showTooltipFromFocus(task, event)}
              onBlur={() => clearTooltipForTask(task)}
              onKeyDown={(event) => {
                if (event.key === "Escape") clearTooltipForTask(task);
              }}
              onClick={(event) => {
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
        {TIME_MARKERS.map((marker) => <span key={marker}>{marker}</span>)}
      </div>

      {tooltip && (
        <div
          className={styles.tooltip}
          id={tooltipId}
          role="tooltip"
          style={{ left: tooltip.left, top: tooltip.top }}
        >
          <strong>{tooltip.task.name}</strong>
          <span>{formatTime(tooltip.task.startTime)} ~ {formatTime(tooltip.task.endTime)}</span>
        </div>
      )}
    </section>
  );
}
