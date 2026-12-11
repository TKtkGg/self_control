const DAY_LABELS = ["月", "火", "水", "木", "金", "土", "日"] as const;

export const DAY_OF_WEEK_COUNT = DAY_LABELS.length;

export function toDayLabel(dayOfWeek: number): string {
  return DAY_LABELS[dayOfWeek];
}

export function toDayName(dayOfWeek: number): string {
  return `${toDayLabel(dayOfWeek)}曜日`;
}

export function getMondayBasedDayOfWeek(date: Date = new Date()): number {
  return (date.getDay() + 6) % DAY_OF_WEEK_COUNT;
}
