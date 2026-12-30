import { redirect } from "next/navigation";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { getLocalIsoDate } from "@/lib/dates.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NewPromiseForm, PromiseStatusForm } from "./PromiseForms";
import styles from "./promises.module.css";

export const metadata = { title: "Promise ledger" };

function formatDate(value, options = {}) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function getFollowThroughStats(promises) {
  const kept = promises.filter((promise) => promise.status === "Kept").length;
  const broken = promises.filter((promise) => promise.status === "Broken").length;
  const inProgress = promises.filter(
    (promise) => promise.status === "In progress",
  ).length;
  const settled = kept + broken;

  return {
    kept,
    inProgress,
    settled,
    keptRate: settled > 0 ? Math.round((kept / settled) * 100) : null,
  };
}

function getStatusClass(status) {
  if (status === "Kept") return styles.kept;
  if (status === "Broken") return styles.broken;
  if (status === "Cancelled") return styles.cancelled;
  return styles.inProgress;
}

export default async function PromisesPage() {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("promises")
    .select(
      "id, title, reason, deadline, status, created_at, completed_date, reflection",
    )
    .eq("user_id", userData.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Your commitments could not be loaded. Please try again.");
  }

  const promises = data ?? [];
  const today = getLocalIsoDate();
  const stats = getFollowThroughStats(promises);
  const overdue = promises.filter(
    (promise) =>
      promise.status === "In progress" && promise.deadline < today,
  ).length;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.sectionLabel}>A record, not a verdict</p>
          <h1>Promises you can return to.</h1>
          <p>
            Name what matters, give it a date, and learn from how it unfolds.
            Plans can change; the record is here to help you notice.
          </p>
        </div>
      </header>

      <section className={styles.snapshot} aria-label="Follow-through snapshot">
        <div className={styles.snapshotLead}>
          <span className={styles.snapshotNumber}>
            {stats.keptRate === null ? "—" : `${stats.keptRate}%`}
          </span>
          <span className={styles.snapshotLabel}>
            {stats.keptRate === null
              ? "No decided commitments yet"
              : "of decided commitments kept"}
          </span>
        </div>
        <div className={styles.snapshotDetail}>
          <span>{stats.kept} kept</span>
          <span>{stats.settled} with an outcome</span>
          <span>{stats.inProgress} still in progress</span>
          {overdue > 0 ? (
            <span>
              {overdue} {overdue === 1 ? "past its date" : "past their dates"}
            </span>
          ) : null}
        </div>
        <p className={styles.snapshotNote}>
          Cancelled plans stay out of this measure. Changing course is part of
          keeping a useful record.
        </p>
      </section>

      <section className={styles.createPanel} aria-labelledby="create-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.sectionLabel}>Make it specific</p>
            <h2 id="create-heading">What do you want to follow through on?</h2>
          </div>
          <p>Start with a commitment small enough to be clear.</p>
        </div>
        <NewPromiseForm />
      </section>

      <section className={styles.ledger} aria-labelledby="ledger-heading">
        <div className={styles.ledgerHeading}>
          <div>
            <p className={styles.sectionLabel}>Your record</p>
            <h2 id="ledger-heading">Commitments</h2>
          </div>
          <span className={styles.count}>
            {promises.length} {promises.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        {promises.length > 0 ? (
          <ul className={styles.list}>
            {promises.map((promise) => (
              <li className={styles.entry} key={promise.id}>
                <article>
                  <header className={styles.entryHeader}>
                    <div className={styles.entryTitleBlock}>
                      <span
                        className={`${styles.status} ${getStatusClass(promise.status)}`}
                      >
                        {promise.status}
                      </span>
                      <h3>{promise.title}</h3>
                    </div>
                    <div className={styles.dates}>
                      <span>
                        By {formatDate(promise.deadline, {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                      {promise.completed_date ? (
                        <span>Kept {formatDate(promise.completed_date)}</span>
                      ) : null}
                    </div>
                  </header>
                  {promise.reason ? (
                    <p className={styles.reason}>{promise.reason}</p>
                  ) : null}
                  {promise.reflection ? (
                    <p className={styles.reflection}>
                      <span>Your reflection</span>
                      {promise.reflection}
                    </p>
                  ) : null}
                  <p className={styles.created}>
                    Added {formatDate(promise.created_at.slice(0, 10))}
                  </p>
                  <PromiseStatusForm promise={promise} />
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.emptyState}>
            Your ledger is clear. Add a commitment above when there’s something
            you want to make room for.
          </p>
        )}
      </section>
    </div>
  );
}
