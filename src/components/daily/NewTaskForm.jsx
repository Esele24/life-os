"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addDailyTask } from "@/app/actions/daily";
import styles from "./daily-task-form.module.css";

function AddButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.addButton} type="submit" disabled={pending}>
      {pending ? "Adding…" : "Add task"}
    </button>
  );
}

export default function NewTaskForm({ date }) {
  const [state, formAction] = useActionState(addDailyTask, {});
  const fieldErrors = state?.fieldErrors ?? {};

  return (
    <form className={styles.form} action={formAction}>
      <input type="hidden" name="scheduledDate" value={date} />

      <div className={styles.titleField}>
        <label htmlFor="new-task-title">Add a task</label>
        <input
          id="new-task-title"
          name="title"
          type="text"
          maxLength={200}
          placeholder="What needs to get done?"
          required
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={fieldErrors.title ? "new-task-title-error" : undefined}
        />
        {fieldErrors.title ? (
          <p className={styles.fieldError} id="new-task-title-error">
            {fieldErrors.title[0]}
          </p>
        ) : null}
      </div>

      <div className={styles.taskOptions}>
        <div className={styles.optionField}>
          <label htmlFor="new-task-time">Time (optional)</label>
          <input id="new-task-time" name="dueTime" type="time" />
          {fieldErrors.dueTime ? (
            <p className={styles.fieldError}>{fieldErrors.dueTime[0]}</p>
          ) : null}
        </div>
        <div className={styles.optionField}>
          <label htmlFor="new-task-priority">Priority</label>
          <select
            id="new-task-priority"
            name="priority"
            defaultValue="normal"
          >
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      <div className={styles.detailsField}>
        <label htmlFor="new-task-details">Notes (optional)</label>
        <input
          id="new-task-details"
          name="details"
          type="text"
          maxLength={1000}
          placeholder="Add a little context"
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
