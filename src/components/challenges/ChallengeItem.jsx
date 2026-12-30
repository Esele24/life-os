"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import {
  deleteChallenge,
  setChallengeStatus,
  toggleChallengeCheckIn,
  updateChallenge,
} from "@/app/actions/challenges";
import { isChallengeDate } from "@/lib/challenges.mjs";
import ChallengeGoalLink from "./ChallengeGoalLink";
import styles from "./challenge-item.module.css";
import formStyles from "./challenge-forms.module.css";

function ActionButton({
  children,
  className,
  pendingText = "Saving…",
  ...props
}) {
  const { pending } = useFormStatus();

  return (
    <button
      className={className}
      type="submit"
      disabled={pending}
      {...props}
    >
      {pending ? pendingText : children}
    </button>
  );
}

function formatChallengeDate(value, options = {}) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function ActionMessage({ state }) {
  if (state?.message) {
    return (
      <p className={styles.error} role="alert">
        {state.message}
      </p>
    );
  }
  if (state?.success) {
    return (
      <p className={styles.success} role="status">
        {state.success}
      </p>
    );
  }
  return null;
}

export default function ChallengeItem({
  challenge,
  checkIns,
  checkInDate,
  linkedGoal,
  activeGoals,
}) {
  const [checkState, checkAction] = useActionState(toggleChallengeCheckIn, {});
  const [editState, editAction] = useActionState(updateChallenge, {});
  const [statusState, statusAction] = useActionState(setChallengeStatus, {});
  const [deleteState, deleteAction] = useActionState(deleteChallenge, {});
  const isActive = challenge.status === "active";
  const isCompleted = challenge.status === "completed";
  const checkedIn = checkIns.some((item) => item.check_in_date === checkInDate);
  const dateIsInWindow = isChallengeDate(
    checkInDate,
    challenge.start_date,
    challenge.end_date,
  );
  const errors = editState?.fieldErrors ?? {};
  const id = challenge.id;

  return (
    <li
      className={`${styles.item} ${isCompleted ? styles.completed : ""} ${
        !isActive && !isCompleted ? styles.archived : ""
      }`}
    >
      <article>
        <header className={styles.header}>
          <div className={styles.titleBlock}>
            <p className={styles.status}>{challenge.status}</p>
            <h3>{challenge.title}</h3>
            <p className={styles.dateRange}>
              {formatChallengeDate(challenge.start_date)} –{" "}
              {formatChallengeDate(challenge.end_date)}
            </p>
          </div>
          <div className={styles.actions}>
            {isActive ? (
              <>
                <form action={statusAction}>
                  <input type="hidden" name="challengeId" value={id} />
                  <input type="hidden" name="status" value="completed" />
                  <input
                    type="hidden"
                    name="expectedUpdatedAt"
                    value={challenge.updated_at}
                  />
                  <ActionButton className={styles.secondaryButton}>
                    Complete
                  </ActionButton>
                </form>
                <form action={statusAction}>
                  <input type="hidden" name="challengeId" value={id} />
                  <input type="hidden" name="status" value="archived" />
                  <input
                    type="hidden"
                    name="expectedUpdatedAt"
                    value={challenge.updated_at}
                  />
                  <ActionButton className={styles.secondaryButton}>
                    Archive
                  </ActionButton>
                </form>
              </>
            ) : isCompleted ? (
              <>
                <form action={statusAction}>
                  <input type="hidden" name="challengeId" value={id} />
                  <input type="hidden" name="status" value="active" />
                  <input
                    type="hidden"
                    name="expectedUpdatedAt"
                    value={challenge.updated_at}
                  />
                  <ActionButton className={styles.secondaryButton}>
                    Reopen
                  </ActionButton>
                </form>
                <form action={statusAction}>
                  <input type="hidden" name="challengeId" value={id} />
                  <input type="hidden" name="status" value="archived" />
                  <input
                    type="hidden"
                    name="expectedUpdatedAt"
                    value={challenge.updated_at}
                  />
                  <ActionButton className={styles.secondaryButton}>
                    Archive
                  </ActionButton>
                </form>
              </>
            ) : (
              <form action={statusAction}>
                <input type="hidden" name="challengeId" value={id} />
                <input type="hidden" name="status" value="active" />
                <input
                  type="hidden"
                  name="expectedUpdatedAt"
                  value={challenge.updated_at}
                />
                <ActionButton className={styles.secondaryButton}>
                  Restore
                </ActionButton>
              </form>
            )}
            <ConfirmActionForm
              action={deleteAction}
              title="Delete this challenge?"
              message={`“${challenge.title}” and its check-in history will be permanently deleted. Its linked goal will be unlinked.`}
              confirmLabel="Delete challenge"
            >
              <input type="hidden" name="challengeId" value={id} />
              <ActionButton
                className={styles.deleteButton}
                pendingText="Deleting…"
              >
                Delete
              </ActionButton>
            </ConfirmActionForm>
          </div>
        </header>

        {challenge.why ? <p className={styles.why}>{challenge.why}</p> : null}
        <p className={styles.historyCount}>
          {checkIns.length}{" "}
          {checkIns.length === 1 ? "check-in recorded" : "check-ins recorded"}
        </p>

        <section className={styles.checkInPanel} aria-label={`Check-in for ${challenge.title}`}>
          <div>
            <p className={styles.checkInDate}>
              {formatChallengeDate(checkInDate, {
                weekday: "long",
                month: "long",
              })}
            </p>
            <p className={styles.checkInStatus}>
              {!isActive
                ? "This challenge is not active."
                : !dateIsInWindow
                  ? `Choose a date between ${formatChallengeDate(challenge.start_date)} and ${formatChallengeDate(challenge.end_date)}.`
                  : checkedIn
                    ? "A check-in is saved for this date."
                    : "No check-in saved for this date yet."}
            </p>
          </div>
          {isActive && dateIsInWindow ? (
            <form action={checkAction}>
              <input type="hidden" name="challengeId" value={id} />
              <input type="hidden" name="checkInDate" value={checkInDate} />
              <input
                type="hidden"
                name="completed"
                value={checkedIn ? "false" : "true"}
              />
              <ActionButton
                className={
                  checkedIn ? styles.undoCheckInButton : styles.checkInButton
                }
              >
                {checkedIn ? "Remove check-in" : "Record check-in"}
              </ActionButton>
            </form>
          ) : null}
        </section>

        <ChallengeGoalLink
          challengeId={id}
          isActive={isActive}
          linkedGoal={linkedGoal}
          activeGoals={activeGoals}
        />

        {isActive ? (
          <details className={styles.editDetails}>
            <summary>Edit challenge details</summary>
            <form className={formStyles.editForm} action={editAction}>
              <input type="hidden" name="challengeId" value={id} />
              <input
                type="hidden"
                name="expectedUpdatedAt"
                value={challenge.updated_at}
              />
              <div className={formStyles.field}>
                <label htmlFor={`edit-challenge-title-${id}`}>Challenge</label>
                <input
                  id={`edit-challenge-title-${id}`}
                  name="title"
                  type="text"
                  maxLength={160}
                  defaultValue={challenge.title}
                  required
                  aria-invalid={Boolean(errors.title?.[0])}
                  aria-describedby={
                    errors.title?.[0] ? `edit-challenge-title-error-${id}` : undefined
                  }
                />
                {errors.title?.[0] ? (
                  <p
                    className={formStyles.fieldError}
                    id={`edit-challenge-title-error-${id}`}
                  >
                    {errors.title[0]}
                  </p>
                ) : null}
              </div>
              <div className={formStyles.field}>
                <label htmlFor={`edit-challenge-start-${id}`}>Starts</label>
                <input
                  id={`edit-challenge-start-${id}`}
                  name="startDate"
                  type="date"
                  defaultValue={challenge.start_date}
                  required
                  aria-invalid={Boolean(errors.startDate?.[0])}
                  aria-describedby={
                    errors.startDate?.[0]
                      ? `edit-challenge-start-error-${id}`
                      : undefined
                  }
                />
                {errors.startDate?.[0] ? (
                  <p
                    className={formStyles.fieldError}
                    id={`edit-challenge-start-error-${id}`}
                  >
                    {errors.startDate[0]}
                  </p>
                ) : null}
              </div>
              <div className={formStyles.field}>
                <label htmlFor={`edit-challenge-end-${id}`}>Ends</label>
                <input
                  id={`edit-challenge-end-${id}`}
                  name="endDate"
                  type="date"
                  defaultValue={challenge.end_date}
                  required
                  aria-invalid={Boolean(errors.endDate?.[0])}
                  aria-describedby={
                    errors.endDate?.[0]
                      ? `edit-challenge-end-error-${id}`
                      : undefined
                  }
                />
                {errors.endDate?.[0] ? (
                  <p
                    className={formStyles.fieldError}
                    id={`edit-challenge-end-error-${id}`}
                  >
                    {errors.endDate[0]}
                  </p>
                ) : null}
              </div>
              <div className={formStyles.field}>
                <label htmlFor={`edit-challenge-why-${id}`}>Why this matters</label>
                <textarea
                  id={`edit-challenge-why-${id}`}
                  name="why"
                  rows={3}
                  maxLength={1000}
                  defaultValue={challenge.why}
                  aria-invalid={Boolean(errors.why?.[0])}
                  aria-describedby={
                    errors.why?.[0] ? `edit-challenge-why-error-${id}` : undefined
                  }
                />
                {errors.why?.[0] ? (
                  <p
                    className={formStyles.fieldError}
                    id={`edit-challenge-why-error-${id}`}
                  >
                    {errors.why[0]}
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
              <ActionButton className={formStyles.primaryButton}>
                Save challenge
              </ActionButton>
            </form>
          </details>
        ) : null}

        <ActionMessage state={checkState} />
        <ActionMessage state={statusState} />
        <ActionMessage state={deleteState} />
      </article>
    </li>
  );
}
