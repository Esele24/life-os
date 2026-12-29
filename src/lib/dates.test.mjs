import assert from "node:assert/strict";
import test from "node:test";
import { isIsoDate, isValidTimeRange, shiftIsoDate } from "./dates.mjs";

test("validates real calendar dates, including leap days", () => {
  assert.equal(isIsoDate("2028-02-29"), true);
  assert.equal(isIsoDate("2027-02-29"), false);
  assert.equal(isIsoDate("2027-13-01"), false);
  assert.equal(isIsoDate("2027-2-01"), false);
});

test("shifts dates across month and year boundaries", () => {
  assert.equal(shiftIsoDate("2027-01-01", -1), "2026-12-31");
  assert.equal(shiftIsoDate("2027-02-28", 1), "2027-03-01");
});

test("rejects invalid date navigation input", () => {
  assert.throws(() => shiftIsoDate("not-a-date", 1), TypeError);
  assert.throws(() => shiftIsoDate("2027-01-01", 1.5), TypeError);
});

test("validates time blocks and allows adjacent blocks", () => {
  assert.equal(isValidTimeRange("09:00", "10:00"), true);
  assert.equal(isValidTimeRange("10:00", "10:00"), false);
  assert.equal(isValidTimeRange("11:00", "10:00"), false);
  assert.equal(isValidTimeRange("24:00", "25:00"), false);
});
