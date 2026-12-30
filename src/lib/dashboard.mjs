import { isIsoDate } from "./dates.mjs";

const millisecondsPerDay = 24 * 60 * 60 * 1000;
const dashboardGreetings = {
  early: [
    (name) => `Up with the early birds${name}? What's on your mind?`,
    (name) => `Starting ahead of the day${name}? What would you like to tackle?`,
    (name) => `An early start${name}? Where should we put your energy?`,
  ],
  day: [
    (name) => `How's the day going${name}?`,
    (name) => `What are you working on today${name}?`,
    (name) => `Welcome${name}!`,
    (name) => `What's taking up your thoughts today${name}?`,
    (name) => `Anything you'd like to make progress on today${name}?`,
  ],
  evening: [
    (name) => `How's your evening going${name}?`,
    (name) => `Wrapping things up or starting fresh${name}?`,
    (name) => `What would make tonight feel well spent${name}?`,
    (name) => `Evening thoughts${name}?`,
  ],
  late: [
    (name) => `Still up${name}? Anything on your mind?`,
    (name) => `Late-night plans${name}?`,
    (name) => `Burning the midnight oil${name}, or just stopping by?`,
  ],
};

export function getDashboardGreeting(hour, displayName = "", variation = 0) {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new TypeError("A local hour between 0 and 23 is required.");
  }
  if (!Number.isFinite(variation) || variation < 0 || variation >= 1) {
    throw new TypeError("A greeting variation between 0 and 1 is required.");
  }

  const daypart =
    hour >= 5 && hour < 11
      ? "early"
      : hour >= 11 && hour < 17
        ? "day"
        : hour >= 17 && hour < 22
          ? "evening"
          : "late";
  const greetings = dashboardGreetings[daypart];
  const greetingIndex = Math.floor(variation * greetings.length);
  const name = displayName?.trim();

  return greetings[greetingIndex](name ? `, ${name}` : "");
}

export function getCalendarYearProgress(date, year = 2027) {
  if (!isIsoDate(date) || !Number.isInteger(year) || year < 1000 || year > 9998) {
    throw new TypeError("A valid ISO date and calendar year are required.");
  }

  const selectedDate = Date.parse(`${date}T00:00:00.000Z`);
  const yearStart = Date.UTC(year, 0, 1);
  const nextYearStart = Date.UTC(year + 1, 0, 1);
  const yearEnd = nextYearStart - millisecondsPerDay;
  const yearLength = (nextYearStart - yearStart) / millisecondsPerDay;
  const elapsedDays =
    selectedDate < yearStart
      ? 0
      : selectedDate >= nextYearStart
        ? yearLength
        : Math.floor((selectedDate - yearStart) / millisecondsPerDay) + 1;
  const daysRemaining = Math.max(
    0,
    Math.ceil((yearEnd - selectedDate) / millisecondsPerDay),
  );

  return {
    year,
    elapsedDays,
    yearLength,
    progressPercent: Math.round((elapsedDays / yearLength) * 100),
    daysRemaining,
  };
}
