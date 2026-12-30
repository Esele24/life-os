"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { deleteOwnAccount } from "@/app/actions/account";
import styles from "./delete-account.module.css";

function DeleteButton() {
  const { pending } = useFormStatus();

  return (
    <button className={styles.deleteButton} type="submit" disabled={pending}>
      {pending ? "Deleting account…" : "Permanently delete account"}
    </button>
  );
}

export default function DeleteAccountForm() {
  const [state, formAction] = useActionState(deleteOwnAccount, {});
  const confirmationError = state?.fieldErrors?.confirmation?.[0];

  return (
    <section className={styles.panel} aria-labelledby="delete-account-heading">
      <div>
        <p className={styles.sectionLabel}>Permanent action</p>
        <h2 id="delete-account-heading">Delete account</h2>
        <p className={styles.description}>
          This permanently deletes your account and all saved LIFE OS data,
          including plans, goals, habits, challenges, and Wheel of Life ratings.
          This cannot be undone.
        </p>
      </div>

      <form className={styles.form} action={formAction}>
        <div className={styles.field}>
          <label htmlFor="delete-account-confirmation">
            Type DELETE to confirm
          </label>
          <input
            id="delete-account-confirmation"
            name="confirmation"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            minLength={6}
            maxLength={6}
            pattern="DELETE"
            required
            aria-invalid={Boolean(confirmationError)}
            aria-describedby={
              confirmationError
                ? "delete-account-confirmation-error"
                : "delete-account-confirmation-help"
            }
          />
          {confirmationError ? (
            <p
              className={styles.error}
              id="delete-account-confirmation-error"
            >
              {confirmationError}
            </p>
          ) : (
            <p
              className={styles.hint}
              id="delete-account-confirmation-help"
            >
              Your saved data will be removed immediately.
            </p>
          )}
        </div>
        {state?.message ? (
          <p className={styles.error} role="alert">
            {state.message}
          </p>
        ) : null}
        <DeleteButton />
      </form>
    </section>
  );
}
