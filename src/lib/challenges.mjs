import { isIsoDate } from "./dates.mjs";

export function isChallengeDate(date, startDate, endDate) {
  return (
    isIsoDate(date) &&
    isIsoDate(startDate) &&
    isIsoDate(endDate) &&
    startDate <= endDate &&
    date >= startDate &&
    date <= endDate
  );
}
