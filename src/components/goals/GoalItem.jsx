"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import {
  addGoalMilestone,
  deleteGoal,
  setGoalStatus,
  updateGoal,
} from "@/app/actions/goals";
import { getGoalProgress } from "@/lib/goals.mjs";
import GoalMilestone from "./GoalMilestone";
import formStyles from "./goal-forms.module.css";
import styles from "./goal-item.module.css";

function GoalButton({ children, className, pendingText = "Saving…" }) {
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
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function ActionMessage({ state }) {
  if (state?.message) {
    return (
      <p className={styles.actionError} role="alert">
        {state.message}
      </p>
    );
  }
  if (state?.success) {
    return (
      <p className={styles.actionSuccess} role="status">
        {state.success}
      </p>
    );
  }
  return null;
}

export default function GoalItem({ goal, milestones }) {
  const [editState, editAction] = useActionState(updateGoal, {});
  const [milestoneState, milestoneAction] = useActionState(
    addGoalMilestone,
    {},
  );
  const [statusState, statusAction] = useActionState(setGoalStatus, {});
  const [deleteState, deleteAction] = useActionState(deleteGoal, {});
  const progress = getGoalProgress(milestones);
  const isActive = goal.status === "active";
  const isCompleted = goal.status === "completed";
  const id = goal.id;

  return (
    <article
      className={`${styles.goal} ${isCompleted ? styles.completed : ""} ${
        !isActive && !isCompleted ? styles.archived : ""
      }`}
    >
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <span className={styles.status}>{goal.status}</span>
          <h3>{goal.title}</h3>
          {goal.target_date ? (
            <p className={styles.targetDate}>
              Target date: {formatGoalDate(goal.target_date)}
            </p>
          ) : (
            <p className={styles.targetDate}>No target date</p>
          )}
        </div>
        <div className={styles.goalActions}>
          {isActive ? (
            <>
              <form action={statusAction}>
                <input type="hidden" name="goalId" value={id} />
                <input type="hidden" name="status" value="completed" />
                <input
                  type="hidden"
                  name="expectedUpdatedAt"
                  value={goal.updated_at}
                />
                <GoalButton className={styles.secondaryButton}>
                  Mark complete
                </GoalButton>
              </form>
              <form action={statusAction}>
                <input type="hidden" name="goalId" value={id} />
                <input type="hidden" name="status" value="archived" />
                <input
                  type="hidden"
                  name="expectedUpdatedAt"
                  value={goal.updated_at}
                />
                <GoalButton className={styles.secondaryButton}>
                  Archive
                </GoalButton>
              </form>
            </>
          ) : isCompleted ? (
            <>
              <form action={statusAction}>
                <input type="hidden" name="goalId" value={id} />
                <input type="hidden" name="status" value="active" />
                <input
                  type="hidden"
                  name="expectedUpdatedAt"
                  value={goal.updated_at}
                />
                <GoalButton className={styles.secondaryButton}>
                  Reopen goal
                </GoalButton>
              </form>
              <form action={statusAction}>
                <input type="hidden" name="goalId" value={id} />
                <input type="hidden" name="status" value="archived" />
                <input
                  type="hidden"
                  name="expectedUpdatedAt"
                  value={goal.updated_at}
                />
                <GoalButton className={styles.secondaryButton}>
                  Archive
                </GoalButton>
              </form>
            </>
          ) : (
            <form action={statusAction}>
              <input type="hidden" name="goalId" value={id} />
              <input type="hidden" name="status" value="active" />
              <input
                type="hidden"
                name="expectedUpdatedAt"
                value={goal.updated_at}
              />
              <GoalButton className={styles.secondaryButton}>
                Reopen goal
              </GoalButton>
            </form>
          )}
          <ConfirmActionForm
            action={deleteAction}
            title="Delete this goal?"
            message={`“${goal.title}” and all its milestones will be permanently deleted.`}
            confirmLabel="Delete goal"
          >
            <input type="hidden" name="goalId" value={id} />
            <GoalButton
              className={styles.deleteButton}
              pendingText="Deleting…"
            >
              Delete
            </GoalButton>
          </ConfirmActionForm>
        </div>
      </header>

      {goal.why ? <p className={styles.why}>{goal.why}</p> : null}

      <div className={styles.progressBlock}>
        <div className={styles.progressLabel}>
          <span>Milestones</span>
          {progress.total > 0 ? (
            <span>
              {progress.completed} of {progress.total} complete
            </span>
          ) : (
            <span>None added yet</span>
          )}
        </div>
        {progress.total > 0 ? (
          <progress
            className={styles.progress}
            value={progress.completed}
            max={progress.total}
            aria-label={`${progress.completed} of ${progress.total} milestones complete`}
          />
        ) : (
          <p className={styles.progressNote}>
            Add milestones to see progress here.
          </p>
        )}
      </div>

      <section
        className={styles.milestones}
        aria-labelledby={`milestones-heading-${id}`}
      >
        <h4 id={`milestones-heading-${id}`}>Milestones</h4>
        {milestones.length > 0 ? (
          <ul className={styles.milestoneList}>
            {milestones.map((milestone) => (
              <GoalMilestone
                key={milestone.id}
                goalId={id}
                milestone={milestone}
                isActive={isActive}
              />
            ))}
          </ul>
        ) : (
          <p className={styles.emptyMilestones}>
            Break this goal into a few steps you can recognize as complete.
          </p>
        )}

        {isActive ? (
          <form className={formStyles.addMilestoneForm} action={milestoneAction}>
            <input type="hidden" name="goalId" value={id} />
            <div className={formStyles.field}>
              <label htmlFor={`milestone-title-${id}`}>Add a milestone</label>
              <input
                id={`milestone-title-${id}`}
                name="title"
                type="text"
                maxLength={160}
                placeholder="A clear step toward this goal"
                required
                aria-invalid={Boolean(milestoneState?.fieldErrors?.title?.[0])}
                aria-describedby={
                  milestoneState?.fieldErrors?.title?.[0]
                    ? `milestone-title-error-${id}`
                    : undefined
                }
              />
              {milestoneState?.fieldErrors?.title?.[0] ? (
                <p
                  className={formStyles.fieldError}
                  id={`milestone-title-error-${id}`}
                >
                  {milestoneState.fieldErrors.title[0]}
                </p>
              ) : null}
            </div>
            <div className={formStyles.field}>
              <label htmlFor={`milestone-date-${id}`}>Target date</label>
              <input
                id={`milestone-date-${id}`}
                name="targetDate"
                type="date"
                aria-invalid={Boolean(
                  milestoneState?.fieldErrors?.targetDate?.[0],
                )}
                aria-describedby={
                  milestoneState?.fieldErrors?.targetDate?.[0]
                    ? `milestone-date-error-${id}`
                    : undefined
                }
              />
              {milestoneState?.fieldErrors?.targetDate?.[0] ? (
                <p
                  className={formStyles.fieldError}
                  id={`milestone-date-error-${id}`}
                >
                  {milestoneState.fieldErrors.targetDate[0]}
                </p>
              ) : null}
            </div>
            <GoalButton className={formStyles.secondaryButton}>
              Add milestone
            </GoalButton>
          </form>
        ) : null}
        <ActionMessage state={milestoneState} />
      </section>

      {isActive ? (
        <details className={styles.editDetails}>
          <summary>Edit goal details</summary>
          <form className={formStyles.editForm} action={editAction}>
            <input type="hidden" name="goalId" value={id} />
            <input
              type="hidden"
              name="expectedUpdatedAt"
              value={goal.updated_at}
            />
            <div className={formStyles.field}>
              <label htmlFor={`edit-goal-title-${id}`}>Goal</label>
              <input
                id={`edit-goal-title-${id}`}
                name="title"
                type="text"
                maxLength={160}
                defaultValue={goal.title}
                required
                aria-invalid={Boolean(editState?.fieldErrors?.title?.[0])}
                aria-describedby={
                  editState?.fieldErrors?.title?.[0]
                    ? `edit-goal-title-error-${id}`
                    : undefined
                }
              />
              {editState?.fieldErrors?.title?.[0] ? (
                <p
                  className={formStyles.fieldError}
                  id={`edit-goal-title-error-${id}`}
                >
                  {editState.fieldErrors.title[0]}
                </p>
              ) : null}
            </div>
            <div className={formStyles.field}>
              <label htmlFor={`edit-goal-date-${id}`}>Target date</label>
              <input
                id={`edit-goal-date-${id}`}
                name="targetDate"
                type="date"
                defaultValue={goal.target_date ?? ""}
                aria-invalid={Boolean(editState?.fieldErrors?.targetDate?.[0])}
                aria-describedby={
                  editState?.fieldErrors?.targetDate?.[0]
                    ? `edit-goal-date-error-${id}`
                    : undefined
                }
              />
              {editState?.fieldErrors?.targetDate?.[0] ? (
                <p
                  className={formStyles.fieldError}
                  id={`edit-goal-date-error-${id}`}
                >
                  {editState.fieldErrors.targetDate[0]}
                </p>
              ) : null}
            </div>
            <div className={formStyles.field}>
              <label htmlFor={`edit-goal-why-${id}`}>Why this matters</label>
              <textarea
                id={`edit-goal-why-${id}`}
                name="why"
                rows={3}
                maxLength={1000}
                defaultValue={goal.why}
                aria-invalid={Boolean(editState?.fieldErrors?.why?.[0])}
                aria-describedby={
                  editState?.fieldErrors?.why?.[0]
                    ? `edit-goal-why-error-${id}`
                    : undefined
                }
              />
              {editState?.fieldErrors?.why?.[0] ? (
                <p
                  className={formStyles.fieldError}
                  id={`edit-goal-why-error-${id}`}
                >
                  {editState.fieldErrors.why[0]}
                </p>
              ) : null}
            </div>
            {editState?.message ? (
              <p className={formStyles.error} role="alert">
                {editState.message}
              </p>
            ) : editState?.success ? (
              <p className={formStyles.success} role="status">
                {editState.success}
              </p>
            ) : null}
            <GoalButton className={formStyles.primaryButton}>
              Save goal
            </GoalButton>
          </form>
        </details>
      ) : null}

      <ActionMessage state={statusState} />
      <ActionMessage state={deleteState} />
    </article>
  );
}
