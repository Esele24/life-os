import { isIsoDate } from "./dates.mjs";

export const analyticsCategories = [
  { value: "all", label: "All categories" },
  { value: "daily", label: "Daily planning" },
  { value: "goals", label: "Goals" },
  { value: "habits", label: "Habits" },
  { value: "routines", label: "Routines" },
  { value: "life-admin", label: "Life admin" },
  { value: "wheel", label: "Wheel of Life" },
  { value: "promises", label: "Promises" },
  { value: "reviews", label: "Reviews" },
];

const millisecondsPerDay = 24 * 60 * 60 * 1000;

function toIsoDate(year, monthIndex, day) {
  const date = new Date(Date.UTC(year, monthIndex, day));
  return date.toISOString().slice(0, 10);
}

function getPreviousRange(start, end) {
  const length =
    (Date.parse(`${end}T00:00:00.000Z`) -
      Date.parse(`${start}T00:00:00.000Z`)) /
      millisecondsPerDay +
    1;
  const previousEnd = new Date(
    Date.parse(`${start}T00:00:00.000Z`) - millisecondsPerDay,
  )
    .toISOString()
    .slice(0, 10);
  const previousStart = new Date(
    Date.parse(`${start}T00:00:00.000Z`) - length * millisecondsPerDay,
  )
    .toISOString()
    .slice(0, 10);

  return isIsoDate(previousStart) && isIsoDate(previousEnd)
    ? { previousStart, previousEnd }
    : { previousStart: null, previousEnd: null };
}

export function getAnalyticsPeriod(selection = {}, today) {
  if (!isIsoDate(today)) {
    throw new TypeError("A valid current date is required.");
  }

  const period = ["year", "quarter", "month", "custom"].includes(selection.period)
    ? selection.period
    : "year";
  let start;
  let end;
  let label;

  if (period === "custom") {
    if (
      !isIsoDate(selection.from) ||
      !isIsoDate(selection.to) ||
      selection.from > selection.to
    ) {
      throw new TypeError("Choose a valid date range.");
    }
    start = selection.from;
    end = selection.to;
    label = `${start} to ${end}`;
  } else if (period === "month") {
    const monthValue =
      typeof selection.month === "string" &&
      /^\d{4}-(0[1-9]|1[0-2])$/.test(selection.month)
        ? selection.month
        : today.slice(0, 7);
    const [year, month] = monthValue.split("-").map(Number);
    start = `${monthValue}-01`;
    end = toIsoDate(year, month, 0);
    label = new Intl.DateTimeFormat("en-GB", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${start}T12:00:00.000Z`));
  } else if (period === "quarter") {
    const currentYear = Number(today.slice(0, 4));
    const year = Number(selection.year);
    const selectedYear =
      Number.isInteger(year) && year >= 1000 && year <= 9999
        ? year
        : currentYear;
    const quarter = Number(selection.quarter);
    const selectedQuarter =
      Number.isInteger(quarter) && quarter >= 1 && quarter <= 4 ? quarter : 1;
    const monthIndex = (selectedQuarter - 1) * 3;
    start = toIsoDate(selectedYear, monthIndex, 1);
    end = toIsoDate(selectedYear, monthIndex + 3, 0);
    label = `Q${selectedQuarter} ${selectedYear}`;
  } else {
    const year = Number(selection.year);
    const selectedYear =
      Number.isInteger(year) && year >= 1000 && year <= 9999
        ? year
        : Number(today.slice(0, 4));
    start = `${selectedYear}-01-01`;
    end = `${selectedYear}-12-31`;
    label = String(selectedYear);
  }

  return {
    period,
    start,
    end,
    label,
    ...getPreviousRange(start, end),
  };
}
