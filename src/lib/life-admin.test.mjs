import assert from "node:assert/strict";
import test from "node:test";
import {
  getLifeAdminMonthGrid,
  getNextLifeAdminDate,
  shiftLifeAdminMonth,
} from "./life-admin.mjs";

test("advances recurring dates while preserving monthly and yearly anchors", () => {
  assert.equal(getNextLifeAdminDate("2026-12-30", "daily"), "2026-12-31");
  assert.equal(getNextLifeAdminDate("2026-12-30", "weekly"), "2027-01-06");
  assert.equal(getNextLifeAdminDate("2027-01-31", "monthly", 31), "2027-02-28");
  assert.equal(getNextLifeAdminDate("2027-02-28", "monthly", 31), "2027-03-31");
  assert.equal(getNextLifeAdminDate("2027-02-28", "yearly", 29), "2028-02-29");
});

test("rejects recurring dates beyond the supported calendar range", () => {
  assert.throws(() => getNextLifeAdminDate("9999-12-31", "daily"), RangeError);
  assert.throws(
    () => getNextLifeAdminDate("9999-12-31", "yearly", 31),
    RangeError,
  );
});

test("builds a Monday-first six-week calendar around the selected month", () => {
  const days = getLifeAdminMonthGrid("2026-12-30");

  assert.equal(days.length, 42);
  assert.equal(days[0].date, "2026-11-30");
  assert.equal(days[0].isCurrentMonth, false);
  assert.equal(days.find((day) => day.date === "2026-12-01").isCurrentMonth, true);
  assert.equal(days.at(-1).date, "2027-01-10");
  assert.throws(() => getLifeAdminMonthGrid("not-a-date"), TypeError);
  assert.throws(() => getNextLifeAdminDate("2026-12-30", "none"), RangeError);
  assert.equal(shiftLifeAdminMonth("2027-01-31", 1), "2027-02-28");
  assert.equal(shiftLifeAdminMonth("2027-01-31", -1), "2026-12-31");
});
