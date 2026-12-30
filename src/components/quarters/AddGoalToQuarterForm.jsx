"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { assignGoalToQuarter } from "@/app/actions/quarters";
import styles from "./quarter-forms.module.css";

function AddButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.secondaryButton} type="submit" disabled={pending}>
      {pending ? "Adding…" : "Add goal"}
    </button>
  );
}

export default function AddGoalToQuarterForm({ year, quarter, goals }) {
  const [state, formAction] = useActionState(assignGoalToQuarter, {});
  const id = `quarter-goal-${year}-${quarter}`;
  const goalError = state?.fieldErrors?.goalId?.[0];

  return (
    <form className={styles.assignForm} action={formAction}>
      <input type="hidden" name="year" value={year} />
      <input type="hidden" name="quarter" value={quarter} />
      <div className={styles.field}>
        <label htmlFor={id}>Add an active goal to this quarter</label>
        <select
          id={id}
          name="goalId"
          defaultValue=""
          required
          aria-invalid={Boolean(goalError)}
          aria-describedby={goalError ? `${id}-error` : undefined}
        >
          <option value="" disabled>
            Choose a goal
          </option>
          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </select>
        {goalError ? (
          <p className={styles.fieldError} id={`${id}-error`}>
            {goalError}
          </p>
        ) : null}
      </div>
      {state?.message ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
        </p>
      ) : null}
      <AddButton />
    </form>
  );
}
