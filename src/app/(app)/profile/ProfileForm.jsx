"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveProfile } from "@/app/actions/auth";
import styles from "./profile-form.module.css";

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.save} type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save profile"}
    </button>
  );
}

function SaveStatus({ localStatus, state }) {
  const { pending } = useFormStatus();
  const statusText = pending
    ? "Saving…"
    : localStatus || (state?.message ? "Not saved" : "Saved");

  return (
    <p className={styles.saveStatus} role="status" aria-live="polite">
      {statusText}
    </p>
  );
}

export default function ProfileForm({ profile }) {
  const [state, formAction] = useActionState(saveProfile, {});
  const errors = state?.fieldErrors ?? {};
  const formRef = useRef(null);
  const [changeCount, setChangeCount] = useState(0);
  const [localStatus, setLocalStatus] = useState("");

  useEffect(() => {
    if (changeCount === 0) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      if (!formRef.current) {
        return;
      }

      if (!formRef.current.checkValidity()) {
        setLocalStatus("Complete the required fields to save.");
        return;
      }

      formRef.current.requestSubmit();
    }, 650);

    return () => window.clearTimeout(timeoutId);
  }, [changeCount]);

  function handleChange() {
    setLocalStatus("Unsaved changes");
    setChangeCount((count) => count + 1);
  }

  return (
    <form
      ref={formRef}
      className={styles.form}
      action={formAction}
      onChange={handleChange}
      onSubmit={() => setLocalStatus("")}
    >
      <SaveStatus localStatus={localStatus} state={state} />
      <div className={styles.field}>
        <label htmlFor="displayName">Name</label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          autoComplete="name"
          maxLength={80}
          defaultValue={profile.display_name}
          aria-invalid={Boolean(errors.displayName)}
          aria-describedby={errors.displayName ? "displayName-error" : undefined}
        />
        {errors.displayName ? (
          <p className={styles.fieldError} id="displayName-error">
            {errors.displayName[0]}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="yearTheme">Theme for 2027</label>
        <input
          id="yearTheme"
          name="yearTheme"
          type="text"
          maxLength={80}
          required
          defaultValue={profile.year_theme}
          aria-invalid={Boolean(errors.yearTheme)}
          aria-describedby={errors.yearTheme ? "yearTheme-error" : undefined}
        />
        {errors.yearTheme ? (
          <p className={styles.fieldError} id="yearTheme-error">
            {errors.yearTheme[0]}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="wordForYear">Word for the year</label>
        <input
          id="wordForYear"
          name="wordForYear"
          type="text"
          maxLength={40}
          required
          defaultValue={profile.word_for_year}
          aria-invalid={Boolean(errors.wordForYear)}
          aria-describedby={errors.wordForYear ? "wordForYear-error" : undefined}
        />
        {errors.wordForYear ? (
          <p className={styles.fieldError} id="wordForYear-error">
            {errors.wordForYear[0]}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="declaration">Personal declaration</label>
        <textarea
          id="declaration"
          name="declaration"
          rows={6}
          maxLength={2000}
          defaultValue={profile.personal_declaration}
          aria-invalid={Boolean(errors.declaration)}
          aria-describedby={errors.declaration ? "declaration-error" : undefined}
        />
        {errors.declaration ? (
          <p className={styles.fieldError} id="declaration-error">
            {errors.declaration[0]}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="currencyCode">Currency code</label>
        <input
          id="currencyCode"
          name="currencyCode"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          pattern="[A-Za-z]{3}"
          maxLength={3}
          required
          defaultValue={profile.currency_code}
          aria-invalid={Boolean(errors.currencyCode)}
          aria-describedby={errors.currencyCode ? "currencyCode-error" : undefined}
        />
        <p className={styles.hint}>Use a three-letter code, such as NGN.</p>
        {errors.currencyCode ? (
          <p className={styles.fieldError} id="currencyCode-error">
            {errors.currencyCode[0]}
          </p>
        ) : null}
      </div>

      {state?.message ? (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      ) : null}
      {state?.success ? (
        <p className={styles.success} role="status">
          {state.success}
        </p>
      ) : null}

      <div className={styles.actions}>
        <SaveButton />
      </div>
    </form>
  );
}
