"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import {
  deleteHabit,
  setHabitActive,
  setHabitCheckIn,
} from "@/app/actions/daily";
import styles from "./habit-item.module.css";

function ActionButton({
  children,
  className,
  pendingText = "Saving…",
  ...props
}) {
  const { pending } = useFormStatus();

  return (
    <button className={className} type="submit" disabled={pending} {...props}>
      {pending ? pendingText : children}
    </button>
  );
}

export default function HabitItem({ habit, date, completed }) {
  const [checkState, checkAction] = useActionState(setHabitCheckIn, {});
  const [activeState, activeAction] = useActionState(setHabitActive, {});
  const [deleteState, deleteAction] = useActionState(deleteHabit, {});
  const isActive = habit.is_active;

  return (
    <li className={`${styles.item} ${!isActive ? styles.archived : ""}`}>
      <div className={styles.content}>
        <div className={styles.copy}>
          <h3>{habit.title}</h3>
          <p>
            {!isActive
              ? "Archived habit. Past check-ins are kept."
              : completed
                ? "Checked off for this day."
                : "Not checked off yet."}
          </p>
        </div>

        {isActive ? (
          <form action={checkAction}>
            <input type="hidden" name="habitId" value={habit.id} />
            <input type="hidden" name="checkInDate" value={date} />
            <input
              type="hidden"
              name="completed"
              value={completed ? "false" : "true"}
            />
            <ActionButton
              className={completed ? styles.undoButton : styles.checkButton}
              aria-pressed={completed}
            >
              {completed ? "Undo check-in" : "Mark done"}
            </ActionButton>
          </form>
        ) : null}

        <form action={activeAction}>
          <input type="hidden" name="habitId" value={habit.id} />
          <input type="hidden" name="isActive" value={isActive ? "false" : "true"} />
          <ActionButton className={styles.archiveButton}>
            {isActive ? "Archive" : "Restore"}
          </ActionButton>
        </form>

        <ConfirmActionForm
          action={deleteAction}
          title="Delete this habit?"
          message={`“${habit.title}” and its past check-ins will be permanently deleted.`}
          confirmLabel="Delete habit"
        >
          <input type="hidden" name="habitId" value={habit.id} />
          <ActionButton
            className={styles.deleteButton}
            pendingText="Deleting…"
          >
            Delete
          </ActionButton>
        </ConfirmActionForm>
      </div>

      {checkState?.message ? (
        <p className={styles.error} role="alert">
          {checkState.message}
        </p>
      ) : checkState?.success ? (
        <p className={styles.success} role="status">
          {checkState.success}
        </p>
      ) : null}
      {activeState?.message ? (
        <p className={styles.error} role="alert">
          {activeState.message}
        </p>
      ) : activeState?.success ? (
        <p className={styles.success} role="status">
          {activeState.success}
        </p>
      ) : null}
      {deleteState?.message ? (
        <p className={styles.error} role="alert">
          {deleteState.message}
        </p>
      ) : deleteState?.success ? (
        <p className={styles.success} role="status">
          {deleteState.success}
        </p>
      ) : null}
    </li>
  );
}
