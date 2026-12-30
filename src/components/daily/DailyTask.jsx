"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Check, RotateCcw, Trash2 } from "lucide-react";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import {
  deleteDailyTask,
  editDailyTask,
  toggleDailyTask,
} from "@/app/actions/daily";
import styles from "./daily-task.module.css";

function ActionButton({ children, className, ...props }) {
  const { pending } = useFormStatus();

  return (
    <button
      className={className}
      type="submit"
      disabled={pending}
      {...props}
    >
      {children}
    </button>
  );
}

export default function DailyTask({ date, task, activeGoals, linkedGoal }) {
  const [toggleState, toggleAction] = useActionState(toggleDailyTask, {});
  const [editState, editAction] = useActionState(editDailyTask, {});
  const [deleteState, deleteAction] = useActionState(deleteDailyTask, {});
  const completed = Boolean(task.completed_at);
  const dueTime = task.due_time?.slice(0, 5);
  const goalOptions =
    linkedGoal && !activeGoals.some((goal) => goal.id === linkedGoal.id)
      ? [...activeGoals, linkedGoal]
      : activeGoals;

  return (
    <li className={`${styles.task} ${completed ? styles.completed : ""}`}>
      <div className={styles.taskTopline}>
        <form action={toggleAction}>
          <input type="hidden" name="taskId" value={task.id} />
          <input
            type="hidden"
            name="completed"
            value={completed ? "false" : "true"}
          />
          <input
            type="hidden"
            name="expectedUpdatedAt"
            value={task.updated_at}
          />
          <ActionButton
            className={styles.completeButton}
            aria-label={
              completed ? `Reopen task: ${task.title}` : `Complete task: ${task.title}`
            }
          >
            {completed ? (
              <RotateCcw size={16} aria-hidden="true" />
            ) : (
              <Check size={16} aria-hidden="true" />
            )}
            <span>{completed ? "Reopen" : "Complete"}</span>
          </ActionButton>
        </form>

        <div className={styles.taskTitleBlock}>
          <h3>{task.title}</h3>
          {task.details ? <p>{task.details}</p> : null}
          {linkedGoal ? (
            <Link className={styles.taskGoal} href="/goals">
              Goal: {linkedGoal.title}
              {linkedGoal.status !== "active"
                ? ` (${linkedGoal.status})`
                : ""}
            </Link>
          ) : null}
        </div>

        <div className={styles.taskMeta}>
          {dueTime ? <time>{dueTime}</time> : null}
          <span className={`${styles.priority} ${styles[task.priority]}`}>
            {task.priority}
          </span>
        </div>
      </div>

      {toggleState?.message ? (
        <p className={styles.taskMessage} role="alert">
          {toggleState.message}
        </p>
      ) : null}

      <div className={styles.taskActions}>
        <details className={styles.editDetails}>
          <summary>Edit task</summary>
          <form className={styles.editForm} action={editAction}>
            <input type="hidden" name="taskId" value={task.id} />
            <input
              type="hidden"
              name="expectedUpdatedAt"
              value={task.updated_at}
            />
            <input type="hidden" name="scheduledDate" value={date} />

            <label htmlFor={`title-${task.id}`}>Task</label>
            <input
              id={`title-${task.id}`}
              name="title"
              type="text"
              maxLength={200}
              required
              defaultValue={task.title}
            />
            <label htmlFor={`details-${task.id}`}>Notes</label>
            <textarea
              id={`details-${task.id}`}
              name="details"
              rows={2}
              maxLength={1000}
              defaultValue={task.details}
            />
            <label htmlFor={`goal-${task.id}`}>Linked goal</label>
            <select
              id={`goal-${task.id}`}
              name="goalId"
              defaultValue={task.goal_id ?? ""}
            >
              <option value="">No linked goal</option>
              {goalOptions.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                  {goal.status !== "active" ? ` (${goal.status})` : ""}
                </option>
              ))}
            </select>
            {editState?.fieldErrors?.goalId?.[0] ? (
              <p className={styles.taskMessage} role="alert">
                {editState.fieldErrors.goalId[0]}
              </p>
            ) : null}
            <div className={styles.editOptions}>
              <div>
                <label htmlFor={`time-${task.id}`}>Time</label>
                <input
                  id={`time-${task.id}`}
                  name="dueTime"
                  type="time"
                  defaultValue={dueTime ?? ""}
                />
              </div>
              <div>
                <label htmlFor={`priority-${task.id}`}>Priority</label>
                <select
                  id={`priority-${task.id}`}
                  name="priority"
                  defaultValue={task.priority}
                >
                  <option value="high">High</option>
                  <option value="normal">Normal</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
            {editState?.message ? (
              <p className={styles.taskMessage} role="alert">
                {editState.message}
              </p>
            ) : null}
            <ActionButton className={styles.minorButton}>Save task</ActionButton>
          </form>
        </details>

        <ConfirmActionForm
          action={deleteAction}
          title="Remove this task?"
          message={`“${task.title}” will be removed from this day’s plan.`}
          confirmLabel="Remove task"
        >
          <input type="hidden" name="taskId" value={task.id} />
          <input
            type="hidden"
            name="expectedUpdatedAt"
            value={task.updated_at}
          />
          <ActionButton
            className={styles.deleteButton}
            aria-label={`Delete task: ${task.title}`}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Remove</span>
          </ActionButton>
        </ConfirmActionForm>
      </div>

      {deleteState?.message ? (
        <p className={styles.taskMessage} role="alert">
          {deleteState.message}
        </p>
      ) : null}
    </li>
  );
}
