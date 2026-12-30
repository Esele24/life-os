import styles from "./promises.module.css";
import formStyles from "./promise-forms.module.css";

export default function LoadingPromises() {
  return (
    <div className={styles.page} aria-busy="true">
      <header className={styles.header}>
        <p className={styles.sectionLabel}>Your record</p>
        <h1>Opening your promise ledger…</h1>
      </header>
      <p className={formStyles.success} role="status">
        Loading your private commitments.
      </p>
    </div>
  );
}
