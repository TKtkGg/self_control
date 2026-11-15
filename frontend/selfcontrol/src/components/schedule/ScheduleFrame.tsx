import type { ReactNode } from "react";
import type { Task } from "@/types/schedule";
import styles from "./ScheduleFrame.module.css";

type ScheduleFrameProps = {
  tasks: Task[];
  isLoading?: boolean;
  ariaLabel?: string;
  renderTaskName?: (task: Task) => ReactNode;
  statusMessage?: string;
  statusMessageRole?: "status";
};

function formatTime(time: string): string {
  const [hourValue, minuteValue] = time.split(":");
  const hour = Number(hourValue);
  const minute = Number(minuteValue);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return time;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export default function ScheduleFrame({
  tasks,
  isLoading = false,
  ariaLabel = "予定一覧",
  renderTaskName,
  statusMessage,
  statusMessageRole,
}: ScheduleFrameProps) {
  const rowCount = Math.max(7, tasks.length);

  return (
    <section className={styles.frame} aria-label={ariaLabel} aria-busy={isLoading}>
      <table className={styles.table}>
        <tbody>
          {Array.from({ length: rowCount }, (_, index) => {
            const task = tasks[index];

            return (
              <tr key={task?.id ?? `empty-row-${index}`}>
                <td>{task && (renderTaskName ? renderTaskName(task) : task.name)}</td>
                <td>
                  {task && `${formatTime(task.startTime)} ~ ${formatTime(task.endTime)}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {statusMessage && (
        <p className={styles.statusMessage} role={statusMessageRole}>
          {statusMessage}
        </p>
      )}
    </section>
  );
}
