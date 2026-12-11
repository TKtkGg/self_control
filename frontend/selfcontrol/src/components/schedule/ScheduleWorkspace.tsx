import type { ReactNode } from "react";
import type { Task } from "@/types/schedule";
import ScheduleFrame from "@/components/schedule/ScheduleFrame";
import TaskTimeline from "@/components/schedule/TaskTimeline";
import styles from "./ScheduleWorkspace.module.css";

type ScheduleWorkspaceProps = {
  title: ReactNode;
  tasks: Task[];
  weekdayList: ReactNode;
  titleSize?: "normal" | "compact" | "small";
  isLoading?: boolean;
  readOnlyTimeline?: boolean;
  timelineAriaLabel?: string;
  tableAriaLabel?: string;
  renderTaskName?: (task: Task) => ReactNode;
  notice?: ReactNode;
  tableActions?: ReactNode;
  footer?: ReactNode;
};

export default function ScheduleWorkspace({
  title,
  tasks,
  weekdayList,
  titleSize = "normal",
  isLoading = false,
  readOnlyTimeline = false,
  timelineAriaLabel = "24時間の予定タイムライン",
  tableAriaLabel = "予定一覧",
  renderTaskName,
  notice,
  tableActions,
  footer,
}: ScheduleWorkspaceProps) {
  const titleClassName = titleSize === "small"
    ? `${styles.title} ${styles.titleSmall}`
    : titleSize === "compact"
      ? `${styles.title} ${styles.titleCompact}`
      : styles.title;

  return (
    <section className={styles.workspace} aria-busy={isLoading}>
      <h1 className={titleClassName}>{title}</h1>

      {notice}

      <TaskTimeline
        tasks={tasks}
        readOnly={readOnlyTimeline}
        ariaLabel={timelineAriaLabel}
      />

      <div className={styles.scheduleArea}>
        <div className={styles.weekdayList}>{weekdayList}</div>

        <div className={styles.tableColumn}>
          <ScheduleFrame
            tasks={tasks}
            isLoading={isLoading}
            ariaLabel={tableAriaLabel}
            renderTaskName={renderTaskName}
          />
          {tableActions}
        </div>
      </div>

      {footer && <footer className={styles.footer}>{footer}</footer>}
    </section>
  );
}
