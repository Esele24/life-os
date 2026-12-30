import test from "node:test";
import assert from "node:assert/strict";
import {
  formatReviewPeriod,
  getReviewRange,
  normalizeReviewPeriod,
  shiftReviewPeriod,
} from "./reviews.mjs";

test("normalizes each review type to the right period boundary", () => {
  assert.equal(normalizeReviewPeriod("weekly", "2026-12-30"), "2026-12-28");
  assert.equal(normalizeReviewPeriod("monthly", "2026-12-30"), "2026-12-01");
  assert.equal(normalizeReviewPeriod("quarterly", "2026-12-30"), "2026-10-01");
  assert.equal(normalizeReviewPeriod("annual", "2026-12-30"), "2026-01-01");
  assert.equal(normalizeReviewPeriod("weekly", "2026-02-30"), null);
});

test("shifts reviews across period boundaries without changing cadence", () => {
  assert.equal(shiftReviewPeriod("weekly", "2026-12-28", 1), "2027-01-04");
  assert.equal(shiftReviewPeriod("monthly", "2026-12-01", 1), "2027-01-01");
  assert.equal(shiftReviewPeriod("quarterly", "2026-10-01", 1), "2027-01-01");
  assert.equal(shiftReviewPeriod("annual", "2026-01-01", -1), "2025-01-01");
});

test("formats a period with its actual start and end dates", () => {
  assert.deepEqual(getReviewRange("weekly", "2026-12-30"), {
    start: "2026-12-28",
    end: "2027-01-03",
  });
  assert.equal(formatReviewPeriod("quarterly", "2026-11-03"), "Q4 2026");
});
