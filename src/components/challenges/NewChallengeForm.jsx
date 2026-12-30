"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createChallenge } from "@/app/actions/challenges";
import styles from "./challenge-forms.module.css";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.primaryButton} type="submit" disabled={pending}>
      {pending ? "Creating…" : "Create challenge"}
    </button>
  );
}

export default function NewChallengeForm() {
  const [state, formAction] = useActionState(createChallenge, {});
  const errors = state?.fieldErrors ?? {};

  return (
    <form className={styles.createForm} action={formAction}>
      <div className={styles.field}>
        <label htmlFor="challenge-title">Challenge</label>
        <input
          id="challenge-title"
          name="title"
          type="text"
          maxLength={160}
          placeholder="A clear challenge you want to take on"
          required
          aria-invalid={Boolean(errors.title?.[0])}
          aria-describedby={errors.title?.[0] ? "challenge-title-error" : undefined}
        />
        {errors.title?.[0] ? (
          <p className={styles.fieldError} id="challenge-title-error">
            {errors.title[0]}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="challenge-start-date">Starts</label>
        <input
          id="challenge-start-date"
          name="startDate"
          type="date"
          required
          aria-invalid={Boolean(errors.startDate?.[0])}
          aria-describedby={
            errors.startDate?.[0] ? "challenge-start-date-error" : undefined
          }
        />
        {errors.startDate?.[0] ? (
          <p className={styles.fieldError} id="challenge-start-date-error">
            {errors.startDate[0]}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="challenge-end-date">Ends</label>
        <input
          id="challenge-end-date"
          name="endDate"
          type="date"
          required
          aria-invalid={Boolean(errors.endDate?.[0])}
          aria-describedby={
            errors.endDate?.[0] ? "challenge-end-date-error" : undefined
          }
        />
        {errors.endDate?.[0] ? (
          <p className={styles.fieldError} id="challenge-end-date-error">
            {errors.endDate[0]}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="challenge-why">Why take this on?</label>
        <textarea
          id="challenge-why"
          name="why"
          rows={3}
          maxLength={1000}
          placeholder="The reason you want to try."
          aria-invalid={Boolean(errors.why?.[0])}
          aria-describedby={errors.why?.[0] ? "challenge-why-error" : undefined}
        />
        {errors.why?.[0] ? (
          <p className={styles.fieldError} id="challenge-why-error">
            {errors.why[0]}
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
