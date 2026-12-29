export function getRoutineProgress(routines, steps, checkIns) {
  const activeRoutines = routines.filter((routine) => routine.is_active);
  const activeRoutineIds = new Set(activeRoutines.map((routine) => routine.id));
  const stepsByRoutine = new Map();

  for (const step of steps) {
    if (!activeRoutineIds.has(step.routine_id)) {
      continue;
    }

    const routineSteps = stepsByRoutine.get(step.routine_id) ?? [];
    routineSteps.push(step);
    stepsByRoutine.set(step.routine_id, routineSteps);
  }

  const completedStepIds = new Set(
    checkIns.map((checkIn) => checkIn.routine_step_id),
  );
  const trackableRoutines = activeRoutines.filter(
    (routine) => (stepsByRoutine.get(routine.id) ?? []).length > 0,
  );
  const completed = trackableRoutines.filter((routine) =>
    stepsByRoutine
      .get(routine.id)
      .every((step) => completedStepIds.has(step.id)),
  ).length;

  return { completed, total: trackableRoutines.length };
}
