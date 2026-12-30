"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { saveReview } from "@/app/actions/reviews";
import styles from "@/app/(app)/reviews/reviews.module.css";

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.saveButton} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save review"}
    </button>
  );
}

export default function ReviewForm({ type, periodStart, groups, answers }) {
  const [state, formAction] = useActionState(saveReview, {});
  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <form className={styles.form} action={formAction}>
      <input type="hidden" name="reviewType" value={type} />
      <input type="hidden" name="periodStart" value={periodStart} />
      <div className={styles.formHeading}>
        <div>
          <p className={styles.sectionLabel}>Your notes, in your own words</p>
          <h2>Make space for the honest version.</h2>
        </div>
        <p>Answer what helps. You can return and edit this review later.</p>
      </div>

      {groups.map((group) => (
        <fieldset className={styles.questionGroup} key={group.title}>
          <legend>{group.title}</legend>
          <div className={styles.fields}>
            {group.questions.map(({ key, label }) => {
              const name = `answer_${key}`;
              const error = fieldErrors[name]?.[0];
              const id = `review-${type}-${periodStart}-${key}`;
              return (
                <div className={styles.field} key={key}>
                  <label htmlFor={id}>{label}</label>
                  <textarea
                    id={id}
                    name={name}
                    rows={3}
                    maxLength={2000}
                    defaultValue={answers[key] ?? ""}
                    placeholder="Write what feels useful to remember."
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                  />
                  {error ? (
                    <p className={styles.fieldError} id={`${id}-error`}>
                      {error}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}

      {state?.message ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
        </p>
      ) : null}
      <footer className={styles.formFooter}>
        <p>Private to your account.</p>
        <SaveButton />
      </footer>
    </form>
  );
}
