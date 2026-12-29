"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveDailyPlan } from "@/app/actions/daily";
import styles from "./daily-plan-form.module.css";

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.saveButton} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save plan"}
    </button>
  );
}

function SaveStatus({ state, localStatus }) {
  const { pending } = useFormStatus();
  const statusText = pending
    ? "Saving…"
    : localStatus || (state?.message ? "Not saved" : "Saved");

  return (
    <p className={styles.status} role="status" aria-live="polite">
      {statusText}
    </p>
  );
}

const priorityFields = [
  { name: "priorityOne", label: "First priority" },
  { name: "priorityTwo", label: "Second priority" },
  { name: "priorityThree", label: "Third priority" },
];

export default function DailyPlanForm({ date, plan }) {
  const [state, formAction, isPending] = useActionState(saveDailyPlan, {});
  const formRef = useRef(null);
  const [changeCount, setChangeCount] = useState(0);
  const [localStatus, setLocalStatus] = useState("");
  const [values, setValues] = useState({
    intention: plan?.intention ?? "",
    priorityOne: plan?.priority_one ?? "",
    priorityTwo: plan?.priority_two ?? "",
    priorityThree: plan?.priority_three ?? "",
  });
  const fieldErrors = state?.fieldErrors ?? {};
  const expectedUpdatedAt = state?.updatedAt || plan?.updated_at || "";

  useEffect(() => {
    if (changeCount === 0 || isPending) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      if (!formRef.current) {
        return;
      }

      if (!formRef.current.checkValidity()) {
        setLocalStatus("Check the highlighted fields before saving.");
        return;
      }

      formRef.current.requestSubmit();
    }, 650);

    return () => window.clearTimeout(timeoutId);
  }, [changeCount, isPending]);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setLocalStatus("Unsaved changes");
    setChangeCount((count) => count + 1);
  }

  return (
    <form
      ref={formRef}
      className={styles.form}
      action={formAction}
      onChange={updateField}
      onSubmit={() => setLocalStatus("")}
    >
      <input type="hidden" name="planDate" value={date} />
      <input
        type="hidden"
        name="expectedUpdatedAt"
        value={expectedUpdatedAt}
      />

      <div className={styles.formHeading}>
        <div>
          <p className={styles.sectionLabel}>Set your direction</p>
          <h2>Make today intentional.</h2>
        </div>
        <SaveStatus state={state} localStatus={localStatus} />
      </div>

      <div className={styles.intentionField}>
        <label htmlFor="intention">Daily intention</label>
        <textarea
          id="intention"
          name="intention"
          rows={3}
          maxLength={1000}
          placeholder="What kind of day do you want to create?"
          value={values.intention}
          aria-invalid={Boolean(fieldErrors.intention)}
          aria-describedby={
            fieldErrors.intention ? "intention-error" : "intention-hint"
          }
        />
        <p className={styles.hint} id="intention-hint">
          A short direction, not another task.
        </p>
        {fieldErrors.intention ? (
          <p className={styles.fieldError} id="intention-error">
            {fieldErrors.intention[0]}
          </p>
        ) : null}
      </div>

      <fieldset className={styles.priorities}>
        <legend>Today’s top three</legend>
        {priorityFields.map(({ name, label }, index) => {
          const error = fieldErrors[name]?.[0];
          return (
            <div className={styles.priorityRow} key={name}>
              <span className={styles.priorityNumber} aria-hidden="true">
                {index + 1}
              </span>
              <div className={styles.priorityField}>
                <label htmlFor={name}>{label}</label>
                <input
                  id={name}
                  name={name}
                  type="text"
                  maxLength={160}
                  value={values[name]}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${name}-error` : undefined}
                />
                {error ? (
                  <p className={styles.fieldError} id={`${name}-error`}>
                    {error}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </fieldset>

      {state?.message ? (
        <div className={styles.actionMessage} role="alert">
          <p>{state.message}</p>
          {state.conflict ? (
            <button
              className={styles.reloadButton}
              type="button"
              onClick={() => window.location.reload()}
            >
              Reload the latest plan
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={styles.formFooter}>
        <p>Changes save automatically after a short pause.</p>
        <SaveButton />
      </div>
    </form>
  );
}
