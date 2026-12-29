"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addRoutineStep } from "@/app/actions/routines";
import styles from "./routine-forms.module.css";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.secondaryButton} type="submit" disabled={pending}>
      {pending ? "Adding…" : "Add step"}
    </button>
  );
}

export default function AddRoutineStepForm({ routineId }) {
  const [state, formAction] = useActionState(addRoutineStep, {});
  const titleError = state?.fieldErrors?.title?.[0];

  return (
    <form className={styles.addStepForm} action={formAction}>
      <input type="hidden" name="routineId" value={routineId} />
      <div className={styles.field}>
        <label htmlFor={`routine-step-${routineId}`}>Next step</label>
        <input
          id={`routine-step-${routineId}`}
          name="title"
          type="text"
          maxLength={160}
          placeholder="Add the next action in your sequence"
          required
          aria-invalid={Boolean(titleError)}
          aria-describedby={
            titleError ? `routine-step-error-${routineId}` : undefined
          }
        />
        {titleError ? (
          <p className={styles.fieldError} id={`routine-step-error-${routineId}`}>
            {titleError}
          </p>
        ) : null}
      </div>
      {state?.message ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : null}
      {state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
        </p>
      ) : null}
      <SubmitButton />
    </form>
  );
}
