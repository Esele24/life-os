import assert from "node:assert/strict";
import test from "node:test";
import { getAnalyticsPeriod } from "./analytics.mjs";

test("resolves year, quarter, and month analytics periods with prior comparisons", () => {
  assert.deepEqual(
    getAnalyticsPeriod({ period: "year", year: "2026" }, "2026-12-30"),
    {
      period: "year",
      start: "2026-01-01",
      end: "2026-12-31",
      label: "2026",
      previousStart: "2025-01-01",
      previousEnd: "2025-12-31",
    },
  );
  assert.equal(
    getAnalyticsPeriod(
      { period: "quarter", year: "2026", quarter: "4" },
      "2026-12-30",
    ).start,
    "2026-10-01",
  );
  assert.equal(
    getAnalyticsPeriod({ period: "month", month: "2024-02" }, "2026-12-30").end,
    "2024-02-29",
  );
});

test("validates custom date ranges and rejects reversed ranges", () => {
  assert.equal(
    getAnalyticsPeriod(
      { period: "custom", from: "2026-12-01", to: "2026-12-10" },
      "2026-12-30",
    ).previousStart,
    "2026-11-21",
  );
  assert.throws(
    () =>
      getAnalyticsPeriod(
        { period: "custom", from: "2026-12-11", to: "2026-12-10" },
        "2026-12-30",
      ),
    TypeError,
  );
});
