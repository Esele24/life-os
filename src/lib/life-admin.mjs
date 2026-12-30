import { isIsoDate, shiftIsoDate } from "./dates.mjs";

export const lifeAdminTypes = [
  { value: "task", label: "General task" },
  { value: "appointment", label: "Appointment" },
  { value: "deadline", label: "Deadline" },
  { value: "important_date", label: "Important date" },
  { value: "reminder", label: "Reminder" },
  { value: "errand", label: "Errand" },
  { value: "renewal", label: "Renewal" },
  { value: "academic", label: "Academic" },
  { value: "personal", label: "Personal admin" },
];

export const lifeAdminPriorities = [
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

export const lifeAdminRecurrences = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Every day" },
  { value: "weekly", label: "Every week" },
  { value: "monthly", label: "Every month" },
  { value: "yearly", label: "Every year" },
];

export function getNextLifeAdminDate(date, recurrence, anchorDay) {
  if (!isIsoDate(date)) {
    throw new TypeError("A valid ISO date is required.");
  }

  if (recurrence === "daily" || recurrence === "weekly") {
    const nextDate = shiftIsoDate(date, recurrence === "daily" ? 1 : 7);
    if (!isIsoDate(nextDate)) {
      throw new RangeError("The next occurrence is outside the supported range.");
    }
    return nextDate;
  }
  if (recurrence !== "monthly" && recurrence !== "yearly") {
    throw new RangeError("Choose a supported recurring interval.");
  }

  const [year, month, day] = date.split("-").map(Number);
  const targetYear = recurrence === "yearly" ? year + 1 : year + Math.floor(month / 12);
  const targetMonth = recurrence === "yearly" ? month - 1 : month % 12;
  const dayOfMonth =
    Number.isInteger(anchorDay) && anchorDay >= 1 && anchorDay <= 31
      ? anchorDay
      : day;
  const lastDay = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();

  const nextDate = [
    String(targetYear).padStart(4, "0"),
    String(targetMonth + 1).padStart(2, "0"),
    String(Math.min(dayOfMonth, lastDay)).padStart(2, "0"),
  ].join("-");

  if (!isIsoDate(nextDate)) {
    throw new RangeError("The next occurrence is outside the supported range.");
  }

  return nextDate;
}

export function getLifeAdminMonthGrid(date) {
  if (!isIsoDate(date)) {
    throw new TypeError("A valid ISO date is required.");
  }

  const [year, month] = date.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const mondayOffset = (firstDay.getUTCDay() + 6) % 7;
  const gridStart = Date.UTC(year, month - 1, 1 - mondayOffset);
  const currentMonth = date.slice(0, 7);

  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(gridStart + index * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    return { date: day, isCurrentMonth: day.slice(0, 7) === currentMonth };
  });
}

export function shiftLifeAdminMonth(date, offset) {
  if (!isIsoDate(date) || !Number.isInteger(offset)) {
    throw new TypeError("A valid ISO date and whole-month offset are required.");
  }

  const [year, month, day] = date.split("-").map(Number);
  const monthStart = new Date(Date.UTC(year, month - 1 + offset, 1));
  const targetYear = monthStart.getUTCFullYear();
  const targetMonth = monthStart.getUTCMonth();
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const shifted = [
    String(targetYear).padStart(4, "0"),
    String(targetMonth + 1).padStart(2, "0"),
    String(Math.min(day, lastDay)).padStart(2, "0"),
  ].join("-");

  if (!isIsoDate(shifted)) {
    throw new RangeError("The destination month is outside the supported range.");
  }

  return shifted;
}
