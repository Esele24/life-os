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
    name: "feeling",
    column: "feeling",
    label: "How did I feel today?",
    placeholder: "Put a few words to how the day felt.",
  },
  {
    name: "gratitude",
    column: "gratitude",
    label: "What am I grateful for?",
    placeholder: "Name something specific from today.",
  },
  {
    name: "wins",
    column: "wins",
    label: "What did I accomplish?",
    placeholder: "Record what you actually did.",
  },
  {
    name: "lessons",
    column: "lessons",
    label: "What did I learn?",
    placeholder: "Capture a lesson or new understanding.",
  },
  {
    name: "challenges",
    column: "challenges",
    label: "What challenged me?",
    placeholder: "Describe what made today difficult.",
  },
  {
    name: "shortcomings",
    column: "shortcomings",
    label: "Where did I fall short?",
    placeholder: "Notice what you want to handle differently.",
  },
  {
    name: "tomorrowFocus",
    column: "tomorrow_focus",
    label: "What should I improve tomorrow?",
    placeholder: "Leave yourself one clear next step.",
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
        <div className={styles.field}>
          <label htmlFor="reflection-promisesKept">
            Did I keep my promises?
          </label>
          <select
            id="reflection-promisesKept"
            name="promisesKept"
            defaultValue={reflection?.promises_kept ?? ""}
          >
            <option value="">Choose if you want to reflect</option>
            <option value="yes">Yes</option>
            <option value="partly">Partly</option>
            <option value="no">No</option>
          </select>
        </div>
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
