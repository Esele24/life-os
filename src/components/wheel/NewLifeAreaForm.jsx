"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createLifeArea } from "@/app/actions/wheel";
import styles from "./wheel-forms.module.css";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.primaryButton} type="submit" disabled={pending}>
      {pending ? "Adding…" : "Add area"}
    </button>
  );
}

export default function NewLifeAreaForm() {
  const [state, formAction] = useActionState(createLifeArea, {});
  const titleError = state?.fieldErrors?.title?.[0];

  return (
    <form className={styles.createForm} action={formAction}>
      <div className={styles.field}>
        <label htmlFor="life-area-title">Area name</label>
        <input
          id="life-area-title"
          name="title"
          type="text"
          maxLength={80}
          placeholder="Name an area that matters to you"
          required
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? "life-area-title-error" : undefined}
        />
        {titleError ? (
          <p className={styles.fieldError} id="life-area-title-error">
            {titleError}
          </p>
        ) : null}
      </div>
      {state?.message ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
        </p>
      ) : null}
      <SubmitButton />
    </form>
  );
}
