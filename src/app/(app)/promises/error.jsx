"use client";

import { useEffect } from "react";
import styles from "./promises.module.css";
import formStyles from "./promise-forms.module.css";

export default function PromisesError({ error, reset }) {
  useEffect(() => {
    console.error("Promise ledger failed to load.", error);
  }, [error]);

  return (
    <section className={styles.page} aria-labelledby="promises-error-heading">
      <div>
        <p className={styles.sectionLabel}>Your record</p>
        <h1 id="promises-error-heading">Your ledger isn’t available right now.</h1>
        <p className={formStyles.error} role="alert">
          Your commitments could not be loaded. Try again in a moment.
        </p>
        <button className={formStyles.button} type="button" onClick={reset}>
          Try again
        </button>
      </div>
    </section>
  );
}
