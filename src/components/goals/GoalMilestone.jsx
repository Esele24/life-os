"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import {
  deleteGoalMilestone,
  setGoalMilestoneCompleted,
} from "@/app/actions/goals";
import styles from "./goal-item.module.css";

function MilestoneButton({ children, className, pendingText = "Saving…" }) {
  const { pending } = useFormStatus();

  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

function formatGoalDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

export default function GoalMilestone({
  goalId,
  milestone,
  isActive,
  allowDelete = true,
}) {
  const [state, formAction] = useActionState(setGoalMilestoneCompleted, {});
  const [deleteState, deleteAction] = useActionState(deleteGoalMilestone, {});
  const isComplete = Boolean(milestone.completed_at);

  return (
    <li className={`${styles.milestone} ${isComplete ? styles.complete : ""}`}>
      <div className={styles.milestoneCopy}>
        <span className={styles.milestoneMark} aria-hidden="true">
          {isComplete ? "✓" : "○"}
        </span>
        <div>
          <h5>{milestone.title}</h5>
          {milestone.target_date ? (
            <p>Target: {formatGoalDate(milestone.target_date)}</p>
          ) : null}
        </div>
      </div>
      {isActive ? (
        <div className={styles.milestoneActions}>
          <form action={formAction}>
            <input type="hidden" name="goalId" value={goalId} />
            <input type="hidden" name="milestoneId" value={milestone.id} />
            <input
              type="hidden"
              name="expectedUpdatedAt"
              value={milestone.updated_at}
            />
            <input
              type="hidden"
              name="completed"
              value={isComplete ? "false" : "true"}
            />
            <MilestoneButton className={styles.milestoneButton}>
              {isComplete ? "Reopen" : "Complete"}
            </MilestoneButton>
          </form>
          {allowDelete ? (
            <ConfirmActionForm
              action={deleteAction}
              title="Delete this milestone?"
              message={`“${milestone.title}” will be removed from this goal.`}
              confirmLabel="Delete milestone"
            >
              <input type="hidden" name="goalId" value={goalId} />
              <input type="hidden" name="milestoneId" value={milestone.id} />
              <input
                type="hidden"
                name="expectedUpdatedAt"
                value={milestone.updated_at}
              />
              <MilestoneButton
                className={styles.deleteMilestoneButton}
                pendingText="Deleting…"
              >
                Delete
              </MilestoneButton>
            </ConfirmActionForm>
          ) : null}
        </div>
      ) : (
        <span className={styles.milestoneStatus}>
          {isComplete ? "Complete" : "Not complete"}
        </span>
      )}
      {state?.message ? (
        <p className={styles.actionError} role="alert">
          {state.message}
        </p>
      ) : state?.success ? (
        <p className={styles.actionSuccess} role="status">
          {state.success}
        </p>
      ) : null}
      {allowDelete && deleteState?.message ? (
        <p className={styles.actionError} role="alert">
          {deleteState.message}
        </p>
      ) : allowDelete && deleteState?.success ? (
        <p className={styles.actionSuccess} role="status">
          {deleteState.success}
        </p>
      ) : null}
    </li>
  );
}
