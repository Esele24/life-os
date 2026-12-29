"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addTimeBlock } from "@/app/actions/daily";
import styles from "./time-block-form.module.css";

function AddButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.primaryButton} type="submit" disabled={pending}>
      {pending ? "Adding…" : "Add time block"}
    </button>
  );
}

export default function NewTimeBlockForm({ date }) {
  const [state, formAction] = useActionState(addTimeBlock, {});
  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <form className={styles.form} action={formAction}>
      <input type="hidden" name="scheduledDate" value={date} />

      <div className={styles.fields}>
        <div className={styles.titleField}>
          <label htmlFor="new-block-title">What are you making time for?</label>
          <input
            id="new-block-title"
            name="title"
            type="text"
            maxLength={160}
            placeholder="Focus session, class, a break…"
            required
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? "new-block-title-error" : undefined}
          />
          {fieldErrors.title ? (
            <p className={styles.fieldError} id="new-block-title-error">
              {fieldErrors.title[0]}
            </p>
          ) : null}
        </div>

        <div className={styles.timeFields}>
          <div>
            <label htmlFor="new-block-start">Starts</label>
            <input id="new-block-start" name="startTime" type="time" required />
            {fieldErrors.startTime ? (
              <p className={styles.fieldError}>{fieldErrors.startTime[0]}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="new-block-end">Ends</label>
            <input id="new-block-end" name="endTime" type="time" required />
            {fieldErrors.endTime ? (
              <p className={styles.fieldError}>{fieldErrors.endTime[0]}</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className={styles.detailsField}>
        <label htmlFor="new-block-details">Notes (optional)</label>
        <input
          id="new-block-details"
          name="details"
          type="text"
          maxLength={1000}
          placeholder="Add context if it helps"
        />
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
