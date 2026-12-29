import assert from "node:assert/strict";
import test from "node:test";
import { getRoutineProgress } from "./routines.mjs";

test("counts a routine only when every step is checked for the selected date", () => {
  const routines = [
    { id: "morning", is_active: true },
    { id: "evening", is_active: true },
    { id: "archived", is_active: false },
  ];
  const steps = [
    { id: "wake", routine_id: "morning" },
    { id: "read", routine_id: "morning" },
    { id: "stretch", routine_id: "evening" },
    { id: "old", routine_id: "archived" },
  ];
  const checkIns = [
    { routine_step_id: "wake" },
    { routine_step_id: "read" },
    { routine_step_id: "stretch" },
    { routine_step_id: "old" },
  ];

  assert.deepEqual(getRoutineProgress(routines, steps, checkIns), {
    completed: 2,
    total: 2,
  });
});

test("does not count empty routines as completed or include archived routines", () => {
  const routines = [
    { id: "empty", is_active: true },
    { id: "archived", is_active: false },
  ];
  const steps = [{ id: "archived-step", routine_id: "archived" }];
  const checkIns = [{ routine_step_id: "archived-step" }];

  assert.deepEqual(getRoutineProgress(routines, steps, checkIns), {
    completed: 0,
    total: 0,
  });
});
