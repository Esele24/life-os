"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { saveDailyReflection } from "@/app/actions/daily";
import styles from "./daily-reflection-form.module.css";

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.saveButton} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save reflection"}
    </button>
  );
}

const reflectionFields = [
  {
    name: "wins",
    column: "wins",
    label: "What went well?",
    placeholder: "Name something you’re glad you did or experienced.",
  },
  {
    name: "lessons",
    column: "lessons",
    label: "What would you adjust?",
    placeholder: "Notice what you want to learn from today.",
  },
  {
    name: "tomorrowFocus",
    column: "tomorrow_focus",
    label: "What matters tomorrow?",
    placeholder: "Leave yourself one clear place to begin.",
  },
];

export default function DailyReflectionForm({ date, reflection }) {
  const [state, formAction] = useActionState(saveDailyReflection, {});
  const expectedUpdatedAt = state?.updatedAt || reflection?.updated_at || "";
  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <form className={styles.form} action={formAction}>
      <input type="hidden" name="reflectionDate" value={date} />
      <input
        type="hidden"
        name="expectedUpdatedAt"
        value={expectedUpdatedAt}
      />

      <div className={styles.heading}>
        <div>
          <p className={styles.sectionLabel}>Close the day</p>
          <h2 id="reflection-heading">Look back with honesty.</h2>
        </div>
        <p className={styles.intro}>
          A few notes for you—not a scorecard.
        </p>
      </div>

      <div className={styles.fields}>
        {reflectionFields.map(({ name, column, label, placeholder }) => {
          const error = fieldErrors[name]?.[0];
          return (
            <div className={styles.field} key={name}>
              <label htmlFor={`reflection-${name}`}>{label}</label>
              <textarea
                id={`reflection-${name}`}
                name={name}
                rows={3}
                maxLength={2000}
                defaultValue={reflection?.[column ?? "tomorrow_focus"] ?? ""}
                placeholder={placeholder}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `reflection-${name}-error` : undefined}
              />
              {error ? (
                <p className={styles.fieldError} id={`reflection-${name}-error`}>
                  {error}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      {state?.message ? (
        <div className={styles.message} role={state.conflict ? "alert" : "status"}>
          <p>{state.message}</p>
          {state.conflict ? (
            <button
              className={styles.reloadButton}
              type="button"
              onClick={() => window.location.reload()}
            >
              Reload the latest reflection
            </button>
          ) : null}
        </div>
      ) : state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
        </p>
      ) : null}

      <div className={styles.footer}>
        <p>Your notes are private to your account.</p>
        <SaveButton />
      </div>
    </form>
  );
}
