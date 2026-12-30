"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import styles from "./auth-form.module.css";

function SubmitButton({ label, disabled }) {
  const { pending } = useFormStatus();

  return (
    <button className={styles.submit} type="submit" disabled={pending || disabled}>
      {pending ? "Please wait…" : label}
    </button>
  );
}

function Field({ id, label, error, ...inputProps }) {
  const errorId = `${id}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error ? (
        <p className={styles.fieldError} id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default function AuthForm({
  action,
  mode,
  configured,
  title,
  description,
  notice,
  successNotice,
}) {
  const [state, formAction] = useActionState(action, {});
  const fieldErrors = state?.fieldErrors ?? {};
  const submitLabels = {
    login: "Sign in",
    register: "Create account",
    recovery: "Send reset link",
    password: "Save new password",
  };

  return (
    <div className={styles.panel}>
      <div className={styles.heading}>
        <p className={styles.sectionLabel}>Your workspace</p>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      {notice ? (
        <p className={styles.formError} role="alert">
          {notice}
        </p>
      ) : null}
      {successNotice ? (
        <p className={styles.formSuccess} role="status">
          {successNotice}
        </p>
      ) : null}

      {!configured ? (
        <div className={styles.notice} role="status">
          <strong>Connect Supabase to continue.</strong>
          <span>
            Copy .env.example to .env.local, add your project URL and publishable
            key, then restart the development server.
          </span>
        </div>
      ) : null}

      <form className={styles.form} action={formAction}>
        {mode === "register" ? (
          <Field
            id="displayName"
            label="Name (optional)"
            type="text"
            autoComplete="name"
            maxLength={80}
            error={fieldErrors.displayName?.[0]}
          />
        ) : null}

        {mode !== "password" ? (
          <Field
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            error={fieldErrors.email?.[0]}
          />
        ) : null}

        {mode === "login" || mode === "register" || mode === "password" ? (
          <Field
            id="password"
            label={mode === "password" ? "New password" : "Password"}
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={8}
            maxLength={128}
            required
            error={fieldErrors.password?.[0]}
          />
        ) : null}

        {state?.message ? (
          <p className={styles.formError} role="alert">
            {state.message}
          </p>
        ) : null}
        {state?.success ? (
          <p className={styles.formSuccess} role="status">
            {state.success}
          </p>
        ) : null}

        <SubmitButton
          label={submitLabels[mode]}
          disabled={!configured}
        />
      </form>

      <nav className={styles.formLinks} aria-label="Account options">
        {mode === "login" ? (
          <>
            <Link href="/forgot-password">Forgot your password?</Link>
            <p>
              New to LIFE OS? <Link href="/register">Create an account</Link>
            </p>
          </>
        ) : null}
        {mode === "register" ? (
          <p>
            Already have an account? <Link href="/login">Sign in</Link>
          </p>
        ) : null}
        {mode === "recovery" || mode === "password" ? (
          <p>
            <Link href="/login">Return to sign in</Link>
          </p>
        ) : null}
      </nav>
    </div>
  );
}
