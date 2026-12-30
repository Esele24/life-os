"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { setChallengeGoalLink } from "@/app/actions/challenges";
import styles from "./challenge-forms.module.css";
import itemStyles from "./challenge-item.module.css";

function LinkButton({ children, pendingText = "Saving…" }) {
  const { pending } = useFormStatus();

  return (
    <button
      className={styles.secondaryButton}
      type="submit"
      disabled={pending}
    >
      {pending ? pendingText : children}
    </button>
  );
}

export default function ChallengeGoalLink({
  challengeId,
  isActive,
  linkedGoal,
  activeGoals,
}) {
  const [state, formAction] = useActionState(setChallengeGoalLink, {});
  const selectId = `challenge-goal-${challengeId}`;

  return (
    <div className={itemStyles.goalLink}>
      {linkedGoal ? (
        <>
          <p>
            Connected goal: <strong>{linkedGoal.title}</strong>
            {linkedGoal.status !== "active" ? ` (${linkedGoal.status})` : ""}
          </p>
          {isActive ? (
            <form action={formAction}>
              <input type="hidden" name="challengeId" value={challengeId} />
              <input type="hidden" name="goalId" value="" />
              <LinkButton pendingText="Removing…">Remove goal link</LinkButton>
            </form>
          ) : null}
        </>
      ) : isActive && activeGoals.length > 0 ? (
        <form className={styles.linkForm} action={formAction}>
          <input type="hidden" name="challengeId" value={challengeId} />
          <div className={styles.field}>
            <label htmlFor={selectId}>Link an active goal (optional)</label>
            <select id={selectId} name="goalId" defaultValue="" required>
              <option value="" disabled>
                Choose a goal
              </option>
              {activeGoals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
            </select>
          </div>
          <LinkButton>Link goal</LinkButton>
        </form>
      ) : (
        <p>No goal linked.</p>
      )}
      {state?.message ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
        </p>
      ) : null}
    </div>
  );
}
