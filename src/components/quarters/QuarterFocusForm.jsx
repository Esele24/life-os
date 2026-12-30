"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { saveQuarterFocus } from "@/app/actions/quarters";
import styles from "./quarter-forms.module.css";

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.primaryButton} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save focus"}
    </button>
  );
}

export default function QuarterFocusForm({
  year,
  quarter,
  focus,
  updatedAt,
}) {
  const [state, formAction] = useActionState(saveQuarterFocus, {});
  const focusError = state?.fieldErrors?.focus?.[0];
  const id = `quarter-focus-${year}-${quarter}`;

  return (
    <form className={styles.focusForm} action={formAction}>
      <input type="hidden" name="year" value={year} />
      <input type="hidden" name="quarter" value={quarter} />
      <input type="hidden" name="expectedUpdatedAt" value={updatedAt ?? ""} />
      <div className={styles.field}>
        <label htmlFor={id}>What matters most this quarter?</label>
        <textarea
          id={id}
          name="focus"
          rows={3}
          maxLength={1000}
          defaultValue={focus}
          placeholder="Write the focus you want to return to."
          aria-invalid={Boolean(focusError)}
          aria-describedby={focusError ? `${id}-error` : undefined}
        />
        {focusError ? (
          <p className={styles.fieldError} id={`${id}-error`}>
            {focusError}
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
      <SaveButton />
    </form>
  );
}
