"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import ConfirmActionForm from "@/components/ConfirmActionForm";
import { deleteRoutine, setRoutineActive } from "@/app/actions/routines";
import RoutineStep from "./RoutineStep";
import AddRoutineStepForm from "./AddRoutineStepForm";
import styles from "./routine-item.module.css";

function RoutineButton({ children, className, pendingText = "Saving…" }) {
  const { pending } = useFormStatus();

  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

export default function RoutineItem({
  routine,
  steps,
  date,
  completedStepIds,
}) {
  const [state, formAction] = useActionState(setRoutineActive, {});
  const [deleteState, deleteAction] = useActionState(deleteRoutine, {});
  const isActive = routine.is_active;

  return (
    <li className={`${styles.item} ${!isActive ? styles.archived : ""}`}>
      <div className={styles.header}>
        <div>
          <h3>{routine.title}</h3>
          <p>
            {isActive
              ? "Add steps in the order you want to do them."
              : "Archived routine. Its step history is kept."}
          </p>
        </div>
        <div className={styles.headerActions}>
          <form action={formAction}>
            <input type="hidden" name="routineId" value={routine.id} />
            <input
              type="hidden"
              name="isActive"
              value={isActive ? "false" : "true"}
            />
            <RoutineButton className={styles.archiveButton}>
              {isActive ? "Archive routine" : "Restore routine"}
            </RoutineButton>
          </form>
          <ConfirmActionForm
            action={deleteAction}
            title="Delete this routine?"
            message={`“${routine.title}”, its steps, and its check-in history will be permanently deleted.`}
            confirmLabel="Delete routine"
          >
            <input type="hidden" name="routineId" value={routine.id} />
            <RoutineButton
              className={styles.deleteButton}
              pendingText="Deleting…"
            >
              Delete routine
            </RoutineButton>
          </ConfirmActionForm>
        </div>
      </div>

      {steps.length > 0 ? (
        <ol className={styles.steps}>
          {steps.map((step, index) =>
            isActive ? (
              <RoutineStep
                key={step.id}
                step={step}
                date={date}
                completed={completedStepIds.includes(step.id)}
              />
            ) : (
              <li className={styles.archivedStep} key={step.id}>
                <span aria-hidden="true">{index + 1}</span>
                {step.title}
              </li>
            ),
          )}
        </ol>
      ) : (
        <p className={styles.emptySteps}>
          {isActive
            ? "This routine has no steps yet."
            : "No steps were added to this routine."}
        </p>
      )}

      {isActive ? <AddRoutineStepForm routineId={routine.id} /> : null}
      {state?.message ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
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
