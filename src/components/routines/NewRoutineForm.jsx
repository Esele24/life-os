"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createRoutine } from "@/app/actions/routines";
import styles from "./routine-forms.module.css";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.primaryButton} type="submit" disabled={pending}>
      {pending ? "Creating…" : "Create routine"}
    </button>
  );
}

export default function NewRoutineForm() {
  const [state, formAction] = useActionState(createRoutine, {});
  const titleError = state?.fieldErrors?.title?.[0];

  return (
    <form className={styles.newRoutineForm} action={formAction}>
      <div className={styles.field}>
        <label htmlFor="routine-title">Name your routine</label>
        <input
          id="routine-title"
          name="title"
          type="text"
          maxLength={120}
          placeholder="Morning start, evening wind-down…"
          required
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? "routine-title-error" : undefined}
        />
        {titleError ? (
          <p className={styles.fieldError} id="routine-title-error">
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
