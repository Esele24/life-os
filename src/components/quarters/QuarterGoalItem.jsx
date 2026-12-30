"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addQuarterMilestone, removeGoalFromQuarter } from "@/app/actions/quarters";
import { getGoalProgress } from "@/lib/goals.mjs";
import GoalMilestone from "@/components/goals/GoalMilestone";
import styles from "./quarter-goal-item.module.css";
import formStyles from "./quarter-forms.module.css";

function ActionButton({ children, className, pendingText = "Saving…" }) {
  const { pending } = useFormStatus();

  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

function formatGoalTarget(value) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

export default function QuarterGoalItem({
  goal,
  milestones,
  year,
  quarter,
  startDate,
  endDate,
}) {
  const [milestoneState, milestoneAction] = useActionState(
    addQuarterMilestone,
    {},
  );
  const [removeState, removeAction] = useActionState(removeGoalFromQuarter, {});
  const progress = getGoalProgress(milestones);
  const isActive = goal.status === "active";
  const titleId = `quarter-goal-title-${goal.id}`;

  return (
    <article className={styles.goal} aria-labelledby={titleId}>
      <header className={styles.header}>
        <div>
          <p className={styles.goalStatus}>{goal.status}</p>
          <h3 id={titleId}>{goal.title}</h3>
          {goal.target_date ? (
            <p className={styles.goalTarget}>
              Goal target: {formatGoalTarget(goal.target_date)}
            </p>
          ) : null}
        </div>
        <form action={removeAction}>
          <input type="hidden" name="year" value={year} />
          <input type="hidden" name="quarter" value={quarter} />
          <input type="hidden" name="goalId" value={goal.id} />
          <ActionButton
            className={styles.removeButton}
            pendingText="Removing…"
          >
            Remove from quarter
          </ActionButton>
        </form>
      </header>

      <div className={styles.progressBlock}>
        <div className={styles.progressLabel}>
          <span>Milestones due in this quarter</span>
          {progress.total > 0 ? (
            <span>
              {progress.completed} of {progress.total} complete
            </span>
          ) : (
            <span>None dated yet</span>
          )}
        </div>
        {progress.total > 0 ? (
          <progress
            className={styles.progress}
            value={progress.completed}
            max={progress.total}
            aria-label={`${progress.completed} of ${progress.total} milestones due this quarter complete`}
          />
        ) : (
          <p className={styles.empty}>
            Add a milestone with a date in this quarter to track progress here.
          </p>
        )}
      </div>

      {milestones.length > 0 ? (
        <ul className={styles.milestoneList}>
          {milestones.map((milestone) => (
            <GoalMilestone
              key={milestone.id}
              goalId={goal.id}
              milestone={milestone}
              isActive={isActive}
              allowDelete={false}
            />
          ))}
        </ul>
      ) : null}

      {isActive ? (
        <form className={formStyles.quarterMilestoneForm} action={milestoneAction}>
          <input type="hidden" name="year" value={year} />
          <input type="hidden" name="quarter" value={quarter} />
          <input type="hidden" name="goalId" value={goal.id} />
          <div className={formStyles.field}>
            <label htmlFor={`quarter-milestone-title-${goal.id}`}>
              Add a milestone for this quarter
            </label>
            <input
              id={`quarter-milestone-title-${goal.id}`}
              name="title"
              type="text"
              maxLength={160}
              placeholder="A clear step toward this goal"
              required
              aria-invalid={Boolean(milestoneState?.fieldErrors?.title?.[0])}
              aria-describedby={
                milestoneState?.fieldErrors?.title?.[0]
                  ? `quarter-milestone-title-error-${goal.id}`
                  : undefined
              }
            />
            {milestoneState?.fieldErrors?.title?.[0] ? (
              <p
                className={formStyles.fieldError}
                id={`quarter-milestone-title-error-${goal.id}`}
              >
                {milestoneState.fieldErrors.title[0]}
              </p>
            ) : null}
          </div>
          <div className={formStyles.field}>
            <label htmlFor={`quarter-milestone-date-${goal.id}`}>
              Target date in this quarter
            </label>
            <input
              id={`quarter-milestone-date-${goal.id}`}
              name="targetDate"
              type="date"
              min={startDate}
              max={endDate}
              required
              aria-invalid={Boolean(
                milestoneState?.fieldErrors?.targetDate?.[0],
              )}
              aria-describedby={
                milestoneState?.fieldErrors?.targetDate?.[0]
                  ? `quarter-milestone-date-error-${goal.id}`
                  : undefined
              }
            />
            {milestoneState?.fieldErrors?.targetDate?.[0] ? (
              <p
                className={formStyles.fieldError}
                id={`quarter-milestone-date-error-${goal.id}`}
              >
                {milestoneState.fieldErrors.targetDate[0]}
              </p>
            ) : null}
          </div>
          {milestoneState?.message && !milestoneState?.fieldErrors ? (
            <p className={formStyles.error} role="alert">
              {milestoneState.message}
            </p>
          ) : milestoneState?.success ? (
            <p className={formStyles.success} role="status">
              {milestoneState.success}
            </p>
          ) : null}
          <ActionButton className={formStyles.secondaryButton}>
            Add milestone
          </ActionButton>
        </form>
      ) : null}
      {removeState?.message ? (
        <p className={styles.error} role="alert">
          {removeState.message}
        </p>
      ) : removeState?.success ? (
        <p className={styles.success} role="status">
          {removeState.success}
        </p>
      ) : null}
    </article>
  );
}
