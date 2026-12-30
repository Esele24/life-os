import assert from "node:assert/strict";
import test from "node:test";
import {
  getCalendarYearProgress,
  getDashboardGreeting,
} from "./dashboard.mjs";
import {
  dashboardWidgetIds,
  defaultDashboardLayout,
  normalizeDashboardLayout,
} from "./dashboard-widgets.mjs";

test("calculates 2027 calendar progress and countdown from the selected date", () => {
  assert.deepEqual(getCalendarYearProgress("2026-12-29"), {
    year: 2027,
    elapsedDays: 0,
    yearLength: 365,
    progressPercent: 0,
    daysRemaining: 367,
  });
  assert.equal(getCalendarYearProgress("2027-01-01").progressPercent, 0);
  assert.equal(getCalendarYearProgress("2027-12-31").progressPercent, 100);
  assert.equal(getCalendarYearProgress("2027-12-31").daysRemaining, 0);
  assert.equal(getCalendarYearProgress("2028-01-01").progressPercent, 100);
});

test("varies the greeting by local daypart and chosen variation", () => {
  assert.match(getDashboardGreeting(6, "Esele", 0), /early birds, Esele/);
  assert.notEqual(
    getDashboardGreeting(6, "Esele", 0),
    getDashboardGreeting(6, "Esele", 0.99),
  );
  assert.match(getDashboardGreeting(13, "Esele"), /day going, Esele/);
  assert.match(getDashboardGreeting(19, "Esele"), /evening going, Esele/);
  assert.match(getDashboardGreeting(2, "Esele"), /Still up, Esele/);
  assert.doesNotMatch(getDashboardGreeting(13, "  "), /,  /);
  assert.throws(() => getDashboardGreeting(24), TypeError);
  assert.throws(() => getDashboardGreeting(13, "Esele", 1), TypeError);
});

test("normalizes missing dashboard preferences and preserves valid customization", () => {
  assert.deepEqual(normalizeDashboardLayout(null), defaultDashboardLayout);
  const custom = {
    order: [...dashboardWidgetIds].reverse(),
    visible: ["focus", "year"],
  };
  assert.deepEqual(normalizeDashboardLayout(custom), custom);
});

test("rejects malformed or unknown dashboard widget preferences", () => {
  assert.throws(() => normalizeDashboardLayout({ order: [], visible: [] }), TypeError);
  assert.throws(
    () =>
      normalizeDashboardLayout({
        order: [...dashboardWidgetIds],
        visible: ["unknown"],
      }),
    TypeError,
  );
  assert.throws(() => getCalendarYearProgress("not-a-date"), TypeError);
});
