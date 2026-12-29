"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createHabit } from "@/app/actions/daily";
import styles from "./new-habit-form.module.css";

function AddButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.button} type="submit" disabled={pending}>
      {pending ? "Adding…" : "Add habit"}
    </button>
  );
}

export default function NewHabitForm() {
  const [state, formAction] = useActionState(createHabit, {});
  const titleError = state?.fieldErrors?.title?.[0];

  return (
    <form className={styles.form} action={formAction}>
      <div className={styles.field}>
        <label htmlFor="habit-title">What do you want to practice?</label>
        <input
          id="habit-title"
          name="title"
          type="text"
          maxLength={160}
          placeholder="For example, read for ten minutes"
          required
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? "habit-title-error" : undefined}
        />
        {titleError ? (
          <p className={styles.fieldError} id="habit-title-error">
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
      <AddButton />
    </form>
  );
}
