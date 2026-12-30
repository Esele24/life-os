"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createPromise, updatePromise } from "@/app/actions/promises";
import styles from "./promise-forms.module.css";

function SubmitButton({ children, pendingText }) {
  const { pending } = useFormStatus();

  return (
    <button className={styles.button} type="submit" disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

function FormMessage({ state }) {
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

export function NewPromiseForm() {
  const [state, formAction] = useActionState(createPromise, {});
  const errors = state?.fieldErrors ?? {};

  return (
    <form className={styles.createForm} action={formAction}>
      <div className={styles.field}>
        <label htmlFor="promise-title">Commitment</label>
        <input
          id="promise-title"
          name="title"
          type="text"
          maxLength={160}
          placeholder="What will you follow through on?"
          required
          aria-invalid={Boolean(errors.title?.[0])}
          aria-describedby={errors.title?.[0] ? "promise-title-error" : undefined}
        />
        {errors.title?.[0] ? (
          <p className={styles.fieldError} id="promise-title-error">
            {errors.title[0]}
          </p>
        ) : null}
      </div>
      <div className={styles.field}>
        <label htmlFor="promise-deadline">By when</label>
        <input
          id="promise-deadline"
          name="deadline"
          type="date"
          required
          aria-invalid={Boolean(errors.deadline?.[0])}
          aria-describedby={
            errors.deadline?.[0] ? "promise-deadline-error" : undefined
          }
        />
        {errors.deadline?.[0] ? (
          <p className={styles.fieldError} id="promise-deadline-error">
            {errors.deadline[0]}
          </p>
        ) : null}
      </div>
      <div className={styles.field}>
        <label htmlFor="promise-reason">Why it matters</label>
        <textarea
          id="promise-reason"
          name="reason"
          rows={2}
          maxLength={1000}
          placeholder="A reason to return to when plans shift"
          aria-invalid={Boolean(errors.reason?.[0])}
          aria-describedby={
            errors.reason?.[0] ? "promise-reason-error" : undefined
          }
        />
        {errors.reason?.[0] ? (
          <p className={styles.fieldError} id="promise-reason-error">
            {errors.reason[0]}
          </p>
        ) : null}
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Adding…">Add commitment</SubmitButton>
    </form>
  );
}

export function PromiseStatusForm({ promise }) {
  const [state, formAction] = useActionState(updatePromise, {});
  const errors = state?.fieldErrors ?? {};
  const id = promise.id;
  const reflectionId = `promise-reflection-${id}`;
  const reflectionErrorId = `${reflectionId}-error`;

  return (
    <form className={styles.updateForm} action={formAction}>
      <input type="hidden" name="promiseId" value={id} />
      <div className={styles.statusField}>
        <label htmlFor={`promise-status-${id}`}>Status</label>
        <select
          id={`promise-status-${id}`}
          name="status"
          defaultValue={promise.status}
        >
          <option value="In progress">In progress</option>
          <option value="Kept">Kept</option>
          <option value="Broken">Broken</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>
      <div className={styles.reflectionField}>
        <label htmlFor={reflectionId}>Reflection or what changed</label>
        <textarea
          id={reflectionId}
          name="reflection"
          rows={2}
          maxLength={1200}
          defaultValue={promise.reflection}
          placeholder="What did you learn, or what got in the way?"
          aria-invalid={Boolean(errors.reflection?.[0])}
          aria-describedby={
            errors.reflection?.[0] ? reflectionErrorId : undefined
          }
        />
        {errors.reflection?.[0] ? (
          <p className={styles.fieldError} id={reflectionErrorId}>
            {errors.reflection[0]}
          </p>
        ) : null}
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Saving…">Save update</SubmitButton>
    </form>
  );
}
