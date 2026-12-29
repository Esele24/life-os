"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Check } from "lucide-react";
import { setRoutineStepCheckIn } from "@/app/actions/routines";
import styles from "./routine-step.module.css";

function CheckButton({ completed, title }) {
  const { pending } = useFormStatus();

  return (
    <button
      className={`${styles.checkButton} ${completed ? styles.checked : ""}`}
      type="submit"
      disabled={pending}
      aria-pressed={completed}
      aria-label={completed ? `Undo ${title}` : `Complete ${title}`}
    >
      <span className={styles.checkMark} aria-hidden="true">
        {completed ? <Check size={12} strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

export default function RoutineStep({ step, date, completed }) {
  const [state, formAction] = useActionState(setRoutineStepCheckIn, {});

  return (
    <li className={styles.item}>
      <form className={styles.form} action={formAction}>
        <input type="hidden" name="stepId" value={step.id} />
        <input type="hidden" name="checkInDate" value={date} />
        <input
          type="hidden"
          name="completed"
          value={completed ? "false" : "true"}
        />
        <CheckButton completed={completed} title={step.title} />
        <span className={completed ? styles.completedTitle : styles.title}>
          {step.title}
        </span>
      </form>
      {state?.message ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
        </p>
      ) : null}
    </li>
  );
}
