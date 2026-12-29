"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createGoal } from "@/app/actions/goals";
import styles from "./goal-forms.module.css";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.primaryButton} type="submit" disabled={pending}>
      {pending ? "Creating…" : "Create goal"}
    </button>
  );
}

export default function NewGoalForm() {
  const [state, formAction] = useActionState(createGoal, {});
  const titleError = state?.fieldErrors?.title?.[0];
  const whyError = state?.fieldErrors?.why?.[0];
  const targetDateError = state?.fieldErrors?.targetDate?.[0];

  return (
    <form className={styles.createForm} action={formAction}>
      <div className={styles.field}>
        <label htmlFor="goal-title">Goal</label>
        <input
          id="goal-title"
          name="title"
          type="text"
          maxLength={160}
          placeholder="What do you want to make happen?"
          required
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? "goal-title-error" : undefined}
        />
        {titleError ? (
          <p className={styles.fieldError} id="goal-title-error">
            {titleError}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="goal-target-date">Target date</label>
        <input
          id="goal-target-date"
          name="targetDate"
          type="date"
          aria-invalid={Boolean(targetDateError)}
          aria-describedby={
            targetDateError ? "goal-target-date-error" : undefined
          }
        />
        {targetDateError ? (
          <p className={styles.fieldError} id="goal-target-date-error">
            {targetDateError}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="goal-why">Why does this matter to you?</label>
        <textarea
          id="goal-why"
          name="why"
          rows={3}
          maxLength={1000}
          placeholder="A short reminder of why you want this."
          aria-invalid={Boolean(whyError)}
          aria-describedby={whyError ? "goal-why-error" : undefined}
        />
        {whyError ? (
          <p className={styles.fieldError} id="goal-why-error">
            {whyError}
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
      <SubmitButton />
    </form>
  );
}
