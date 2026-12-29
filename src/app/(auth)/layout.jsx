import Link from "next/link";
import { connection } from "next/server";
import styles from "./auth-layout.module.css";

export default async function AuthLayout({ children }) {
  await connection();

  return (
    <main className={styles.frame}>
      <aside className={styles.story}>
        <Link className={styles.brand} href="/login" aria-label="LIFE OS sign in">
          LIFE <span>OS</span>
        </Link>

        <div className={styles.storyCopy}>
          <p className={styles.kicker}>A private place to begin again</p>
          <h1>
            Make a life
            <br />
            you can trust.
          </h1>
          <p className={styles.description}>
            Turn the person you hope to become into choices you can make today.
          </p>
        </div>

        <p className={styles.tagline}>
          Build yourself. Expand your capacity. Live intentionally.
        </p>
      </aside>

      <section className={styles.formRegion} aria-label="Account access">
        {children}
      </section>
    </main>
  );
}
