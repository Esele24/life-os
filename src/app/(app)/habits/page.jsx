import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import HabitItem from "@/components/habits/HabitItem";
import NewHabitForm from "@/components/habits/NewHabitForm";
import LocalTodayRedirect from "@/components/daily/LocalTodayRedirect";
import { isIsoDate, shiftIsoDate } from "@/lib/dates.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./habits.module.css";

export const metadata = { title: "Habits" };

function formatHabitDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

export default async function HabitsPage({ searchParams }) {
  const params = await searchParams;
  const date = params.date;

  if (date === undefined) {
    return <LocalTodayRedirect path="/habits" label="habits" />;
  }

  if (typeof date !== "string" || !isIsoDate(date)) {
    return (
      <section className={styles.invalidDate}>
        <p className={styles.sectionLabel}>Habit practice</p>
        <h1>Choose a valid date.</h1>
        <p>The date in this link is not a real calendar day.</p>
        <Link href="/habits">Open today’s habits</Link>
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

  const [habitsResult, checkInsResult] = await Promise.all([
    supabase
      .from("habits")
      .select("id, title, is_active, created_at")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("habit_check_ins")
      .select("habit_id")
      .eq("user_id", userData.user.id)
      .eq("check_in_date", date),
  ]);

  if (habitsResult.error) {
    throw new Error("Your habits could not be loaded. Please try again.");
  }
  if (checkInsResult.error) {
    throw new Error("Your habit check-ins could not be loaded. Please try again.");
  }

  const habits = habitsResult.data ?? [];
  const activeHabits = habits.filter((habit) => habit.is_active);
  const archivedHabits = habits.filter((habit) => !habit.is_active);
  const completedHabitIds = new Set(
    (checkInsResult.data ?? []).map((checkIn) => checkIn.habit_id),
  );
  const previousDate = shiftIsoDate(date, -1);
  const nextDate = shiftIsoDate(date, 1);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.sectionLabel}>Keep a promise to yourself</p>
          <h1>Habits, one day at a time.</h1>
          <p>Practice what matters. Your check-ins belong to you.</p>
        </div>

        <div className={styles.dateControls}>
          <nav className={styles.dayLinks} aria-label="Choose habit date">
            <Link
              className={styles.dayLink}
              href={`/habits?date=${previousDate}`}
              aria-label={`Previous day: ${formatHabitDate(previousDate)}`}
            >
              <ChevronLeft size={17} aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link className={styles.todayLink} href="/habits">
              Today
            </Link>
            <Link
              className={styles.dayLink}
              href={`/habits?date=${nextDate}`}
              aria-label={`Next day: ${formatHabitDate(nextDate)}`}
            >
              <span>Next</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </nav>

          <form className={styles.dateForm} action="/habits" method="get">
            <label htmlFor="habit-date">Check-ins for</label>
            <div className={styles.dateInputGroup}>
              <input
                id="habit-date"
                name="date"
                type="date"
                defaultValue={date}
              />
              <button type="submit">Open</button>
            </div>
          </form>
        </div>
      </header>

      <section className={styles.addPanel} aria-labelledby="add-habit-heading">
        <div>
          <p className={styles.sectionLabel}>Start with one small action</p>
          <h2 id="add-habit-heading">Choose a habit to practice.</h2>
        </div>
        <NewHabitForm />
      </section>

      <section className={styles.habitsPanel} aria-labelledby="active-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.sectionLabel}>For {formatHabitDate(date)}</p>
            <h2 id="active-heading">Your active habits</h2>
          </div>
        </div>

        {activeHabits.length > 0 ? (
          <ul className={styles.habitList}>
            {activeHabits.map((habit) => (
              <HabitItem
                key={habit.id}
                habit={habit}
                date={date}
                completed={completedHabitIds.has(habit.id)}
              />
            ))}
          </ul>
        ) : (
          <p className={styles.emptyState}>
            No habits yet. Add one above to begin building a practice.
          </p>
        )}
      </section>

      {archivedHabits.length > 0 ? (
        <details className={styles.archivedPanel}>
          <summary>Archived habits ({archivedHabits.length})</summary>
          <ul className={styles.habitList}>
            {archivedHabits.map((habit) => (
              <HabitItem
                key={habit.id}
                habit={habit}
                date={date}
                completed={completedHabitIds.has(habit.id)}
              />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
