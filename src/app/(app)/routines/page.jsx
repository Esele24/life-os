import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import LocalTodayRedirect from "@/components/daily/LocalTodayRedirect";
import RoutineItem from "@/components/routines/RoutineItem";
import NewRoutineForm from "@/components/routines/NewRoutineForm";
import { isIsoDate, shiftIsoDate } from "@/lib/dates.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./routines.module.css";

export const metadata = { title: "Routines" };

function formatRoutineDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

export default async function RoutinesPage({ searchParams }) {
  const params = await searchParams;
  const date = params.date;

  if (date === undefined) {
    return <LocalTodayRedirect path="/routines" label="routines" />;
  }

  if (typeof date !== "string" || !isIsoDate(date)) {
    return (
      <section className={styles.invalidDate}>
        <p className={styles.sectionLabel}>Routine practice</p>
        <h1>Choose a valid date.</h1>
        <p>The date in this link is not a real calendar day.</p>
        <Link href="/routines">Open today’s routines</Link>
      </section>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) {
    redirect("/login");
  }

  const [routinesResult, stepsResult, checkInsResult] = await Promise.all([
    supabase
      .from("routines")
      .select("id, title, is_active, created_at")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("routine_steps")
      .select("id, routine_id, title, step_order, created_at")
      .eq("user_id", userData.user.id)
      .order("step_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("routine_step_check_ins")
      .select("routine_step_id")
      .eq("user_id", userData.user.id)
      .eq("check_in_date", date),
  ]);

  if (routinesResult.error) {
    throw new Error("Your routines could not be loaded. Please try again.");
  }
  if (stepsResult.error) {
    throw new Error("Your routine steps could not be loaded. Please try again.");
  }
  if (checkInsResult.error) {
    throw new Error("Your routine check-ins could not be loaded. Please try again.");
  }

  const routines = routinesResult.data ?? [];
  const activeRoutines = routines.filter((routine) => routine.is_active);
  const archivedRoutines = routines.filter((routine) => !routine.is_active);
  const stepsByRoutine = new Map();

  for (const step of stepsResult.data ?? []) {
    const steps = stepsByRoutine.get(step.routine_id) ?? [];
    steps.push(step);
    stepsByRoutine.set(step.routine_id, steps);
  }

  const completedStepIds = (checkInsResult.data ?? []).map(
    (checkIn) => checkIn.routine_step_id,
  );
  const previousDate = shiftIsoDate(date, -1);
  const nextDate = shiftIsoDate(date, 1);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.sectionLabel}>Build a sequence you can return to</p>
          <h1>Routines, made of small steps.</h1>
          <p>Set the order once, then check in each day you practice.</p>
        </div>

        <div className={styles.dateControls}>
          <nav className={styles.dayLinks} aria-label="Choose routine date">
            <Link
              className={styles.dayLink}
              href={`/routines?date=${previousDate}`}
              aria-label={`Previous day: ${formatRoutineDate(previousDate)}`}
            >
              <ChevronLeft size={17} aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link className={styles.todayLink} href="/routines">
              Today
            </Link>
            <Link
              className={styles.dayLink}
              href={`/routines?date=${nextDate}`}
              aria-label={`Next day: ${formatRoutineDate(nextDate)}`}
            >
              <span>Next</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </nav>
          <form className={styles.dateForm} action="/routines" method="get">
            <label htmlFor="routine-date">Practice date</label>
            <div className={styles.dateInputGroup}>
              <input
                id="routine-date"
                name="date"
                type="date"
                defaultValue={date}
              />
              <button type="submit">Open</button>
            </div>
          </form>
        </div>
      </header>

      <section className={styles.createPanel} aria-labelledby="create-heading">
        <div>
          <p className={styles.sectionLabel}>Start with a sequence</p>
          <h2 id="create-heading">Name a routine you want to practice.</h2>
        </div>
        <NewRoutineForm />
      </section>

      <section className={styles.routinesPanel} aria-labelledby="active-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.sectionLabel}>For {formatRoutineDate(date)}</p>
            <h2 id="active-heading">Your routines</h2>
          </div>
          <Link className={styles.habitsLink} href={`/habits?date=${date}`}>
            See habits <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {activeRoutines.length > 0 ? (
          <ul className={styles.routineList}>
            {activeRoutines.map((routine) => (
              <RoutineItem
                key={routine.id}
                routine={routine}
                steps={stepsByRoutine.get(routine.id) ?? []}
                date={date}
                completedStepIds={completedStepIds}
              />
            ))}
          </ul>
        ) : (
          <p className={styles.emptyState}>
            No routines yet. Create one above, then add its steps in order.
          </p>
        )}
      </section>

      {archivedRoutines.length > 0 ? (
        <details className={styles.archivedPanel}>
          <summary>Archived routines ({archivedRoutines.length})</summary>
          <ul className={styles.routineList}>
            {archivedRoutines.map((routine) => (
              <RoutineItem
                key={routine.id}
                routine={routine}
                steps={stepsByRoutine.get(routine.id) ?? []}
                date={date}
                completedStepIds={completedStepIds}
              />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
