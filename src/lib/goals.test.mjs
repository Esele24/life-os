import assert from "node:assert/strict";
import test from "node:test";
import { getGoalProgress } from "./goals.mjs";

test("derives goal progress from completed milestones", () => {
  assert.deepEqual(
    getGoalProgress([
      { completed_at: "2026-12-29T10:00:00Z" },
      { completed_at: null },
      { completed_at: "2026-12-28T10:00:00Z" },
    ]),
    { completed: 2, total: 3, percentage: 67 },
  );
});

test("does not invent progress when a goal has no milestones", () => {
  assert.deepEqual(getGoalProgress([]), {
    completed: 0,
    total: 0,
    percentage: null,
  });
});
