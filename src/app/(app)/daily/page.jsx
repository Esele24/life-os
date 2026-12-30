import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import DailyPlanForm from "@/components/daily/DailyPlanForm";
import DailyReflectionForm from "@/components/daily/DailyReflectionForm";
import DailyTask from "@/components/daily/DailyTask";
import LocalTodayRedirect from "@/components/daily/LocalTodayRedirect";
import NewTaskForm from "@/components/daily/NewTaskForm";
import NewTimeBlockForm from "@/components/daily/NewTimeBlockForm";
import TimeBlock from "@/components/daily/TimeBlock";
import { isIsoDate, shiftIsoDate } from "@/lib/dates.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./daily.module.css";

export const metadata = { title: "Daily Lock In" };

function formatPlanDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

export default async function DailyPage({ searchParams }) {
  const params = await searchParams;
  const date = params.date;

  if (date === undefined) {
    return <LocalTodayRedirect />;
  }

  if (typeof date !== "string" || !isIsoDate(date)) {
    return (
      <section className={styles.invalidDate}>
        <p className={styles.sectionLabel}>Daily planning</p>
        <h1>Choose a valid date.</h1>
        <p>The date in this link is not a real calendar day.</p>
        <Link href="/daily">Open today’s plan</Link>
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

  const [
    planResult,
    tasksResult,
    timeBlocksResult,
    reflectionResult,
    goalsResult,
  ] =
    await Promise.all([
      supabase
        .from("daily_plans")
        .select(
          "id, intention, priority_one, priority_two, priority_three, updated_at",
        )
        .eq("user_id", userData.user.id)
        .eq("plan_date", date)
        .maybeSingle(),
      supabase
        .from("tasks")
        .select(
          "id, title, details, due_time, priority, completed_at, goal_id, updated_at",
        )
        .eq("user_id", userData.user.id)
        .eq("scheduled_date", date)
        .order("due_time", { ascending: true, nullsFirst: false })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("time_blocks")
        .select("id, title, details, start_time, end_time, updated_at")
        .eq("user_id", userData.user.id)
        .eq("scheduled_date", date)
        .order("start_time", { ascending: true }),
      supabase
        .from("daily_reflections")
        .select(
          "feeling, gratitude, wins, lessons, challenges, shortcomings, promises_kept, tomorrow_focus, updated_at",
        )
        .eq("user_id", userData.user.id)
        .eq("reflection_date", date)
        .maybeSingle(),
      supabase
        .from("goals")
        .select("id, title, status")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: true }),
    ]);

  if (planResult.error) {
    throw new Error("Your day plan could not be loaded. Please try again.");
  }
  if (tasksResult.error) {
    throw new Error("Your tasks could not be loaded. Please try again.");
  }
  if (timeBlocksResult.error) {
    throw new Error("Your time blocks could not be loaded. Please try again.");
  }
  if (reflectionResult.error) {
    throw new Error("Your reflection could not be loaded. Please try again.");
  }
  if (goalsResult.error) {
    throw new Error("Your goals could not be loaded. Please try again.");
  }

  const tasks = tasksResult.data ?? [];
  const goals = goalsResult.data ?? [];
  const activeGoals = goals.filter((goal) => goal.status === "active");
  const goalsById = new Map(goals.map((goal) => [goal.id, goal]));
  const timeBlocks = timeBlocksResult.data ?? [];
  const completeCount = tasks.filter((task) => task.completed_at).length;
  const previousDate = shiftIsoDate(date, -1);
  const nextDate = shiftIsoDate(date, 1);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <p className={styles.sectionLabel}>My daily lock in</p>
          <h1>{formatPlanDate(date)}</h1>
          <p>Choose what matters, then give it your attention.</p>
        </div>

        <div className={styles.dateControls}>
          <div className={styles.dayLinks}>
            <Link
              className={styles.dayLink}
              href={`/daily?date=${previousDate}`}
              aria-label={`Previous day: ${formatPlanDate(previousDate)}`}
            >
              <ChevronLeft size={17} aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link className={styles.todayLink} href="/daily">
              Today
            </Link>
            <Link
              className={styles.dayLink}
              href={`/daily?date=${nextDate}`}
              aria-label={`Next day: ${formatPlanDate(nextDate)}`}
            >
              <span>Next</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <form className={styles.dateForm} action="/daily" method="get">
            <label htmlFor="plan-date">Choose a date</label>
            <div className={styles.dateInputGroup}>
              <input id="plan-date" name="date" type="date" defaultValue={date} />
              <button type="submit">Open</button>
            </div>
          </form>
        </div>
      </header>

      <div className={styles.plannerGrid}>
        <DailyPlanForm date={date} plan={planResult.data} />

        <section className={styles.tasksPanel} aria-labelledby="tasks-heading">
          <div className={styles.tasksHeading}>
            <div>
              <p className={styles.sectionLabel}>Follow through</p>
              <h2 id="tasks-heading">Tasks for today</h2>
            </div>
            {tasks.length > 0 ? (
              <p className={styles.completionCount}>
                <strong>{completeCount}</strong> of {tasks.length} complete
              </p>
            ) : null}
          </div>

          <NewTaskForm date={date} goals={activeGoals} />

          {tasks.length > 0 ? (
            <ul className={styles.taskList}>
              {tasks.map((task) => (
                <DailyTask
                  key={`${task.id}:${task.updated_at}`}
                  date={date}
                  task={task}
                  activeGoals={activeGoals}
                  linkedGoal={goalsById.get(task.goal_id) ?? null}
                />
              ))}
            </ul>
          ) : (
            <p className={styles.emptyState}>
              No tasks planned for this day yet. Add one when you’re ready.
            </p>
          )}
        </section>
      </div>

      <section
        className={styles.timeBlocksPanel}
        aria-labelledby="time-blocks-heading"
      >
        <div className={styles.timeBlocksHeader}>
          <div>
            <p className={styles.sectionLabel}>Give your priorities space</p>
            <h2 id="time-blocks-heading">Shape the day</h2>
          </div>
        </div>

        <NewTimeBlockForm date={date} />

        {timeBlocks.length > 0 ? (
          <ol className={styles.timeBlockList}>
            {timeBlocks.map((block) => (
              <TimeBlock
                key={`${block.id}:${block.updated_at}`}
                date={date}
                block={block}
              />
            ))}
          </ol>
        ) : (
          <p className={styles.timeBlockEmpty}>
            No time blocks yet. Add one when you want to reserve time for
            something important.
          </p>
        )}
      </section>

      <section
        className={styles.reflectionPanel}
        aria-labelledby="reflection-heading"
      >
        <DailyReflectionForm date={date} reflection={reflectionResult.data} />
      </section>
    </div>
  );
}
