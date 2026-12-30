import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, ChevronLeft, ChevronRight, Compass } from "lucide-react";
import DashboardCustomizer from "@/components/dashboard/DashboardCustomizer";
import DashboardGreeting from "@/components/dashboard/DashboardGreeting";
import LocalTodayRedirect from "@/components/daily/LocalTodayRedirect";
import ProgressRing from "@/components/dashboard/ProgressRing";
import { getCalendarYearProgress } from "@/lib/dashboard.mjs";
import { normalizeDashboardLayout } from "@/lib/dashboard-widgets.mjs";
import { isIsoDate, shiftIsoDate } from "@/lib/dates.mjs";
import { getRoutineProgress } from "@/lib/routines.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./dashboard.module.css";

export const metadata = { title: "Overview" };

function formatDashboardDate(value, options = {}) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function isReflectionStarted(reflection) {
  return Boolean(
    reflection &&
      ([
        reflection.feeling,
        reflection.gratitude,
        reflection.wins,
        reflection.lessons,
        reflection.challenges,
        reflection.shortcomings,
        reflection.tomorrow_focus,
      ].some((value) => value?.trim().length > 0) || reflection.promises_kept),
  );
}

export default async function DashboardPage({ searchParams }) {
  const params = await searchParams;
  const date = params.date;

  if (date === undefined) {
    return <LocalTodayRedirect path="/dashboard" label="overview" />;
  }

  if (typeof date !== "string" || !isIsoDate(date)) {
    return (
      <section className={styles.invalidDate}>
        <p className={styles.dateLabel}>Your personal workspace</p>
        <h1>Choose a valid date.</h1>
        <p>The date in this link is not a real calendar day.</p>
        <Link href="/dashboard">Open today’s overview</Link>
      </section>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) redirect("/login");

  const weekStart = shiftIsoDate(date, -6);
  const weekDates = Array.from({ length: 7 }, (_, index) =>
    shiftIsoDate(weekStart, index),
  );

  const [
    profileResult,
    planResult,
    tasksResult,
    timeBlocksResult,
    reflectionResult,
    habitsResult,
    checkInsResult,
    routinesResult,
    routineStepsResult,
    routineCheckInsResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "display_name, year_theme, word_for_year, personal_declaration, dashboard_layout",
      )
      .eq("id", userData.user.id)
      .single(),
    supabase
      .from("daily_plans")
      .select("intention, priority_one, priority_two, priority_three")
      .eq("user_id", userData.user.id)
      .eq("plan_date", date)
      .maybeSingle(),
    supabase
      .from("tasks")
      .select("id, title, scheduled_date, completed_at")
      .eq("user_id", userData.user.id)
      .gte("scheduled_date", weekStart)
      .lte("scheduled_date", date),
    supabase
      .from("time_blocks")
      .select("id, title, start_time, end_time")
      .eq("user_id", userData.user.id)
      .eq("scheduled_date", date)
      .order("start_time", { ascending: true }),
    supabase
      .from("daily_reflections")
      .select(
        "feeling, gratitude, wins, lessons, challenges, shortcomings, promises_kept, tomorrow_focus",
      )
      .eq("user_id", userData.user.id)
      .eq("reflection_date", date)
      .maybeSingle(),
    supabase
      .from("habits")
      .select("id, title")
      .eq("user_id", userData.user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("habit_check_ins")
      .select("habit_id, check_in_date")
      .eq("user_id", userData.user.id)
      .gte("check_in_date", weekStart)
      .lte("check_in_date", date),
    supabase
      .from("routines")
      .select("id, title, is_active")
      .eq("user_id", userData.user.id)
      .eq("is_active", true),
    supabase
      .from("routine_steps")
      .select("id, routine_id")
      .eq("user_id", userData.user.id),
    supabase
      .from("routine_step_check_ins")
      .select("routine_step_id")
      .eq("user_id", userData.user.id)
      .eq("check_in_date", date),
  ]);

  if (profileResult.error) {
    throw new Error(
      "Your profile could not be loaded. Check the database setup and try again.",
    );
  }
  if (planResult.error) {
    throw new Error("Your day plan could not be loaded. Please try again.");
  }
  if (tasksResult.error) {
    throw new Error("Your task activity could not be loaded. Please try again.");
  }
  if (timeBlocksResult.error) {
    throw new Error("Your time blocks could not be loaded. Please try again.");
  }
  if (reflectionResult.error) {
    throw new Error("Your reflection could not be loaded. Please try again.");
  }
  if (habitsResult.error) {
    throw new Error("Your habits could not be loaded. Please try again.");
  }
  if (checkInsResult.error) {
    throw new Error("Your habit check-ins could not be loaded. Please try again.");
  }
  if (routinesResult.error) {
    throw new Error("Your routines could not be loaded. Please try again.");
  }
  if (routineStepsResult.error) {
    throw new Error("Your routine steps could not be loaded. Please try again.");
  }
  if (routineCheckInsResult.error) {
    throw new Error("Your routine check-ins could not be loaded. Please try again.");
  }

  const profile = profileResult.data;
  const tasks = tasksResult.data ?? [];
  const todayTasks = tasks.filter((task) => task.scheduled_date === date);
  const todayCompletedTasks = todayTasks.filter((task) => task.completed_at);
  const weekCompletedTasks = tasks.filter((task) => task.completed_at);
  const activeHabits = habitsResult.data ?? [];
  const activeRoutines = routinesResult.data ?? [];
  const checkIns = checkInsResult.data ?? [];
  const activeHabitIds = new Set(activeHabits.map((habit) => habit.id));
  const completedHabitIds = new Set(
    checkIns
      .filter(
        (checkIn) =>
          checkIn.check_in_date === date && activeHabitIds.has(checkIn.habit_id),
      )
      .map((checkIn) => checkIn.habit_id),
  );
  const checkInsByDate = new Map(
    weekDates.map((weekDate) => [
      weekDate,
      checkIns.filter((checkIn) => checkIn.check_in_date === weekDate).length,
    ]),
  );
  const checkInPoints = weekDates.map((weekDate) => ({
    date: weekDate,
    count: checkInsByDate.get(weekDate) ?? 0,
  }));
  const routineProgress = getRoutineProgress(
    activeRoutines,
    routineStepsResult.data ?? [],
    routineCheckInsResult.data ?? [],
  );
  const maxCheckIns = Math.max(1, ...checkInPoints.map(({ count }) => count));
  const previousDate = shiftIsoDate(date, -1);
  const nextDate = shiftIsoDate(date, 1);
  const plan = planResult.data;
  const reflectionStarted = isReflectionStarted(reflectionResult.data);
  const hasPersonalDirection = Boolean(
    profile.word_for_year ||
      profile.year_theme ||
      profile.personal_declaration,
  );
  const topPriorities = [
    plan?.priority_one,
    plan?.priority_two,
    plan?.priority_three,
  ].filter(Boolean);
  const dashboardLayout = normalizeDashboardLayout(profile.dashboard_layout);
  const visibleWidgets = new Set(dashboardLayout.visible);
  const widgetOrder = Object.fromEntries(
    dashboardLayout.order.map((id, index) => [id, index]),
  );
  const annualProgress = getCalendarYearProgress(date);

  return (
    <div className={styles.dashboard}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.dateLabel}>Your personal workspace</p>
          <DashboardGreeting displayName={profile.display_name} />
        </div>
        <Link className={styles.profileLink} href="/profile">
          Edit profile <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </header>

      <div className={styles.dayBar}>
        <div>
          <p className={styles.dayLabel}>Your day, in motion</p>
          <h2>{formatDashboardDate(date)}</h2>
        </div>
        <div className={styles.dateControls}>
          <nav className={styles.dayLinks} aria-label="Choose overview date">
            <Link
              className={styles.dayLink}
              href={`/dashboard?date=${previousDate}`}
              aria-label={`Previous day: ${formatDashboardDate(previousDate)}`}
            >
              <ChevronLeft size={17} aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link className={styles.todayLink} href="/dashboard">
              Today
            </Link>
            <Link
              className={styles.dayLink}
              href={`/dashboard?date=${nextDate}`}
              aria-label={`Next day: ${formatDashboardDate(nextDate)}`}
            >
              <span>Next</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </nav>
          <form className={styles.dateForm} action="/dashboard" method="get">
            <label htmlFor="overview-date">Choose a date</label>
            <div className={styles.dateInputGroup}>
              <input
                id="overview-date"
                name="date"
                type="date"
                defaultValue={date}
              />
              <button type="submit">Open</button>
            </div>
          </form>
        </div>
      </div>

      <DashboardCustomizer initialLayout={dashboardLayout} />

      <div className={styles.overviewGrid}>
        <div
          className={styles.widgetSlot}
          data-widget="focus"
          style={{ order: widgetOrder.focus }}
          hidden={!visibleWidgets.has("focus")}
        >
          <section className={styles.focusPanel} aria-labelledby="focus-heading">
          <div className={styles.focusHeading}>
            <div>
              <p className={styles.eyebrow}>Your direction</p>
              <h2 id="focus-heading">What matters today?</h2>
            </div>
            <Link className={styles.textLink} href={`/daily?date=${date}`}>
              Open daily plan <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {plan?.intention ? (
            <blockquote className={styles.intention}>{plan.intention}</blockquote>
          ) : (
            <p className={styles.emptyFocus}>
              Your daily intention will appear here when you set one.
            </p>
          )}

          {topPriorities.length > 0 ? (
            <ol className={styles.priorityList}>
              {topPriorities.map((priority, index) => (
                <li key={`${index}:${priority}`}>
                  <span aria-hidden="true">{index + 1}</span>
                  <p>{priority}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.emptyPriority}>
              Your top priorities will show here, ready to guide the day.
            </p>
          )}
          </section>
        </div>

        <div
          className={styles.widgetSlot}
          data-widget="progress"
          style={{ order: widgetOrder.progress }}
          hidden={!visibleWidgets.has("progress")}
        >
          <section
            className={styles.progressPanel}
            aria-labelledby="progress-heading"
          >
            <div className={styles.progressHeading}>
              <p className={styles.progressEyebrow}>
                Measured from your check-ins
              </p>
              <h2 id="progress-heading">Today’s progress</h2>
            </div>
            <div className={styles.ringGrid}>
              <ProgressRing
                label="Tasks"
                completed={todayCompletedTasks.length}
                total={todayTasks.length}
                href={`/daily?date=${date}`}
                emptyText="No tasks planned"
              />
              <ProgressRing
                label="Habits"
                completed={completedHabitIds.size}
                total={activeHabits.length}
                href={`/habits?date=${date}`}
                emptyText="No active habits"
              />
              <ProgressRing
                label="Routines"
                completed={routineProgress.completed}
                total={routineProgress.total}
                href={`/routines?date=${date}`}
                emptyText={
                  activeRoutines.length > 0
                    ? "Add steps to start"
                    : "No active routines"
                }
              />
            </div>
          </section>
        </div>

        <div
          className={styles.widgetSlot}
          data-widget="year"
          style={{ order: widgetOrder.year }}
          hidden={!visibleWidgets.has("year")}
        >
          <section className={styles.yearPanel} aria-labelledby="year-heading">
            <p className={styles.eyebrow}>Calendar calculation for this date</p>
            <h2 id="year-heading">2027 calendar</h2>
            <div className={styles.yearStats}>
              <p>
                <strong>{annualProgress.progressPercent}%</strong>
                <span>of the year elapsed</span>
              </p>
              <p>
                <strong>{annualProgress.daysRemaining}</strong>
                <span>days until December 31</span>
              </p>
            </div>
            <p className={styles.yearNote}>
              Calculated from {formatDashboardDate(date)}. This tracks calendar
              time, not personal goal progress.
            </p>
          </section>
        </div>

        <div
          className={styles.widgetSlot}
          data-widget="week"
          style={{ order: widgetOrder.week }}
          hidden={!visibleWidgets.has("week")}
        >
          <section className={styles.weekPanel} aria-labelledby="week-heading">
        <div className={styles.weekHeading}>
          <div>
            <p className={styles.eyebrow}>A record, not a rating</p>
            <h2 id="week-heading">Habit check-ins over seven days</h2>
          </div>
          <Link className={styles.textLink} href={`/habits?date=${date}`}>
            View habits <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {checkInPoints.some(({ count }) => count > 0) ? (
          <div className={styles.weekChart}>
            {checkInPoints.map(({ date: pointDate, count }) => {
              const label = formatDashboardDate(pointDate, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: undefined,
              });
              const weekday = formatDashboardDate(pointDate, {
                weekday: "short",
                day: undefined,
                month: undefined,
                year: undefined,
              });
              return (
                <Link
                  className={styles.chartDay}
                  key={pointDate}
                  href={`/habits?date=${pointDate}`}
                  aria-label={`${label}: ${count} habit ${count === 1 ? "check-in" : "check-ins"}. Open habits for this date.`}
                  title={`${label}: ${count} ${count === 1 ? "check-in" : "check-ins"}`}
                >
                  <span className={styles.chartCount}>{count}</span>
                  <span className={styles.barTrack} aria-hidden="true">
                    <span
                      className={styles.bar}
                      style={{
                        height:
                          count === 0
                            ? "0%"
                            : `${Math.max(12, (count / maxCheckIns) * 100)}%`,
                      }}
                    />
                  </span>
                  <span className={styles.weekday}>{weekday}</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className={styles.weekEmpty}>
            No habit check-ins have been recorded in this seven-day window yet.
            The chart will grow from your real check-ins.
          </p>
        )}
        <p className={styles.weekFootnote}>
          Completed habits per day. Select a day to review its check-ins.
        </p>
          </section>
        </div>

        <div
          className={styles.widgetSlot}
          data-widget="schedule"
          style={{ order: widgetOrder.schedule }}
          hidden={!visibleWidgets.has("schedule")}
        >
          <section
            className={styles.schedulePanel}
            aria-labelledby="schedule-heading"
          >
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.eyebrow}>Your calendar</p>
              <h2 id="schedule-heading">Time reserved</h2>
            </div>
            <Link className={styles.textLink} href={`/daily?date=${date}`}>
              Edit day <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {timeBlocksResult.data?.length > 0 ? (
            <ol className={styles.scheduleList}>
              {timeBlocksResult.data.map((block) => (
                <li key={block.id}>
                  <time dateTime={`${date}T${block.start_time}`}>
                    {block.start_time.slice(0, 5)}
                  </time>
                  <span className={styles.scheduleRule} aria-hidden="true" />
                  <div>
                    <h3>{block.title}</h3>
                    <p>
                      until{" "}
                      <time dateTime={`${date}T${block.end_time}`}>
                        {block.end_time.slice(0, 5)}
                      </time>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.emptySchedule}>
              No time blocks for this day. Add a block to reserve time for
              something that matters.
            </p>
          )}
          </section>
        </div>

        <div
          className={styles.widgetSlot}
          data-widget="identity"
          style={{ order: widgetOrder.identity }}
          hidden={!visibleWidgets.has("identity")}
        >
          <section
            className={styles.identityPanel}
            aria-labelledby="identity-heading"
          >
          <div className={styles.identityTop}>
            <span className={styles.yearMark} aria-hidden="true">
              <Compass size={21} strokeWidth={1.7} />
            </span>
            <div>
              <p className={styles.eyebrow}>Your 2027 direction</p>
              {profile.word_for_year ? (
                <h2 id="identity-heading">{profile.word_for_year}</h2>
              ) : null}
            </div>
          </div>
          {profile.year_theme ? (
            <p className={styles.yearTheme}>{profile.year_theme}</p>
          ) : null}
          {profile.personal_declaration ? (
            <p className={styles.declaration}>
              {profile.personal_declaration}
            </p>
          ) : null}
          {!hasPersonalDirection ? (
            <p className={styles.identityEmpty}>
              Your own word, theme, and declaration will appear here when you
              add them to your profile.
            </p>
          ) : null}
          <div className={styles.identityFooter}>
            <span>
              {weekCompletedTasks.length}{" "}
              {weekCompletedTasks.length === 1 ? "task" : "tasks"} planned on
              these days were completed
            </span>
            <Link className={styles.textLink} href={`/daily?date=${date}`}>
              Review today <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          </section>
        </div>

        <div
          className={styles.widgetSlot}
          data-widget="reflection"
          style={{ order: widgetOrder.reflection }}
          hidden={!visibleWidgets.has("reflection")}
        >
          <Link
            className={styles.reflectionLink}
            href={`/daily?date=${date}#reflection-heading`}
          >
            <span>
              <strong>End-of-day reflection</strong>
              <small>
                {reflectionStarted
                  ? "You’ve started reflecting on this day."
                  : "Leave a few honest notes about this day."}
              </small>
            </span>
            <span className={styles.reflectionAction}>
              {reflectionStarted ? "Continue" : "Begin"}
              <ArrowUpRight size={16} aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
