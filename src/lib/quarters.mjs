import { isIsoDate } from "./dates.mjs";

export const MIN_QUARTER_YEAR = 2000;
export const MAX_QUARTER_YEAR = 2100;

export function getQuarterBounds(year, quarter) {
  if (
    !Number.isInteger(year) ||
    year < MIN_QUARTER_YEAR ||
    year > MAX_QUARTER_YEAR ||
    !Number.isInteger(quarter) ||
    quarter < 1 ||
    quarter > 4
  ) {
    throw new TypeError("Choose a supported year and quarter.");
  }

  const firstMonth = (quarter - 1) * 3;
  const lastMonth = firstMonth + 2;
  const lastDay = new Date(Date.UTC(year, lastMonth + 1, 0)).getUTCDate();

  return {
    startDate: `${year}-${String(firstMonth + 1).padStart(2, "0")}-01`,
    endDate: `${year}-${String(lastMonth + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function isDateWithinQuarter(date, year, quarter) {
  if (
    !isIsoDate(date) ||
    !Number.isInteger(year) ||
    year < MIN_QUARTER_YEAR ||
    year > MAX_QUARTER_YEAR ||
    !Number.isInteger(quarter) ||
    quarter < 1 ||
    quarter > 4
  ) {
    return false;
  }

  const { startDate, endDate } = getQuarterBounds(year, quarter);
  return date >= startDate && date <= endDate;
}

export function shiftQuarter(year, quarter, offset) {
  if (!Number.isInteger(offset)) {
    throw new TypeError("A whole-quarter offset is required.");
  }
  getQuarterBounds(year, quarter);

  const nextIndex = year * 4 + quarter - 1 + offset;
  const nextYear = Math.floor(nextIndex / 4);
  const nextQuarter = (nextIndex % 4) + 1;
  getQuarterBounds(nextYear, nextQuarter);

  return { year: nextYear, quarter: nextQuarter };
}
