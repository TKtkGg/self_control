"use client";

import { Fragment, type ReactNode } from "react";
import type { DaySchedule } from "@/types/schedule";
import { DAY_OF_WEEK_COUNT, toDayLabel, toDayName } from "@/lib/dayOfWeek";
import ScheduleDayRow from "@/components/schedule/ScheduleDayRow";
import styles from "./ScheduleDayList.module.css";

type ScheduleDayListItem = {
  dayOfWeek: number;
  dayName: string;
  shortLabel: string;
  title: string;
  isSelected: boolean;
  schedule: DaySchedule | undefined;
  onSelect: () => void;
};

type ScheduleDayListProps = {
  days: DaySchedule[];
  selectedDay: number | null;
  disabled?: boolean;
  ariaLabel?: string;
  onSelect: (dayOfWeek: number) => void;
  renderDay?: (item: ScheduleDayListItem) => ReactNode;
};

export default function ScheduleDayList({
  days,
  selectedDay,
  disabled = false,
  ariaLabel = "曜日を選択",
  onSelect,
  renderDay,
}: ScheduleDayListProps) {
  return (
    <div className={styles.list} role="list" aria-label={ariaLabel}>
      {Array.from({ length: DAY_OF_WEEK_COUNT }, (_, dayOfWeek) => {
        const schedule = days.find((day) => day.dayOfWeek === dayOfWeek);
        const item: ScheduleDayListItem = {
          dayOfWeek,
          dayName: toDayName(dayOfWeek),
          shortLabel: toDayLabel(dayOfWeek),
          title: schedule?.title.trim() || "タイトル",
          isSelected: selectedDay === dayOfWeek,
          schedule,
          onSelect: () => onSelect(dayOfWeek),
        };

        return (
          <Fragment key={dayOfWeek}>
            {renderDay ? (
              renderDay(item)
            ) : (
              <ScheduleDayRow
                dayName={item.dayName}
                shortLabel={item.shortLabel}
                title={item.title}
                isSelected={item.isSelected}
                readOnly
                disabled={disabled}
                onSelect={item.onSelect}
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
