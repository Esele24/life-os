"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createLifeAdminItem } from "@/app/actions/life-admin";
import {
  lifeAdminPriorities,
  lifeAdminRecurrences,
  lifeAdminTypes,
} from "@/lib/life-admin.mjs";
import styles from "./life-admin-forms.module.css";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.submitButton} type="submit" disabled={pending}>
      {pending ? "Adding…" : "Add to life admin"}
    </button>
  );
}

export default function NewLifeAdminItemForm({ selectedDate }) {
  const [state, formAction] = useActionState(createLifeAdminItem, {});
  const errors = state?.fieldErrors ?? {};

  return (
    <details className={styles.quickAdd} open>
      <summary>Quick add</summary>
      <form className={styles.form} action={formAction}>
        <div className={styles.field}>
          <label htmlFor="life-admin-title">What needs your attention?</label>
          <input
            id="life-admin-title"
            name="title"
            type="text"
            maxLength={160}
            placeholder="Add a task, appointment, or reminder"
            required
            aria-invalid={Boolean(errors.title?.[0])}
            aria-describedby={errors.title?.[0] ? "life-admin-title-error" : undefined}
          />
          {errors.title?.[0] ? (
            <p className={styles.fieldError} id="life-admin-title-error">
              {errors.title[0]}
            </p>
          ) : null}
        </div>
        <div className={styles.grid}>
          <div className={styles.field}>
            <label htmlFor="life-admin-type">Type</label>
            <select id="life-admin-type" name="itemType" defaultValue="task">
              {lifeAdminTypes.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="life-admin-due-date">Date</label>
            <input
              id="life-admin-due-date"
              name="dueDate"
              type="date"
              defaultValue={selectedDate}
              required
              aria-invalid={Boolean(errors.dueDate?.[0])}
              aria-describedby={
                errors.dueDate?.[0] ? "life-admin-date-error" : undefined
              }
            />
            {errors.dueDate?.[0] ? (
              <p className={styles.fieldError} id="life-admin-date-error">
                {errors.dueDate[0]}
              </p>
            ) : null}
          </div>
          <div className={styles.field}>
            <label htmlFor="life-admin-due-time">Time (optional)</label>
            <input
              id="life-admin-due-time"
              name="dueTime"
              type="time"
              aria-invalid={Boolean(errors.dueTime?.[0])}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="life-admin-priority">Priority</label>
            <select id="life-admin-priority" name="priority" defaultValue="normal">
              {lifeAdminPriorities.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="life-admin-recurrence">Repeats</label>
            <select
              id="life-admin-recurrence"
              name="recurrence"
              defaultValue="none"
            >
              {lifeAdminRecurrences.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className={styles.field}>
          <label htmlFor="life-admin-notes">Notes (optional)</label>
          <textarea
            id="life-admin-notes"
            name="notes"
            rows={2}
            maxLength={1000}
          />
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
    </details>
  );
}
