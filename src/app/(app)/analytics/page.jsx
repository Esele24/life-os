import { redirect } from "next/navigation";
import { analyticsCategories, getAnalyticsPeriod } from "@/lib/analytics.mjs";
import { getLocalIsoDate } from "@/lib/dates.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./analytics.module.css";

export const metadata = { title: "Analytics" };

function isInRange(value, start, end) {
  const date = value?.slice(0, 10);
  return Boolean(date && date >= start && date <= end);
}

async function fetchAllRows(buildQuery) {
  const pageSize = 500;
  const rows = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await buildQuery().range(offset, offset + pageSize - 1);
    if (error) return { data: null, error };

    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) return { data: rows, error: null };
  }
}

function getTaskBuckets(tasks, period) {
  const buckets = [];
  const [startYear, startMonth, startDay] = period.start.split("-").map(Number);
  const [endYear, endMonth] = period.end.split("-").map(Number);
  const daily = period.period === "month";
  let year = startYear;
  let month = startMonth;
  let day = daily ? startDay : 1;

  while (year < endYear || (year === endYear && month <= endMonth)) {
    const bucketStart = daily
      ? `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
      : `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-01`;
    const monthLastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const bucketEnd = daily
      ? bucketStart
      : `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(monthLastDay).padStart(2, "0")}`;
    if (bucketStart > period.end) break;

    const bucketTasks = tasks.filter(
      (task) => task.scheduled_date >= bucketStart && task.scheduled_date <= bucketEnd,
    );
    const completed = bucketTasks.filter((task) => task.completed_at).length;
    buckets.push({
      key: daily ? bucketStart : bucketStart.slice(0, 7),
      label: daily
        ? String(day)
        : new Intl.DateTimeFormat("en-GB", {
            month: "short",
            timeZone: "UTC",
          }).format(new Date(`${bucketStart}T12:00:00.000Z`)),
      planned: bucketTasks.length,
      completed,
    });

    if (daily && day < monthLastDay && bucketStart < period.end) {
      day += 1;
    } else {
      month += 1;
      day = 1;
      if (month === 13) {
        month = 1;
        year += 1;
      }
    }

    if (daily && bucketStart === period.end) break;
  }

  return buckets;
}

function Metric({ label, value, note }) {
  return (
    <article className={styles.metric}>
      <p>{label}</p>
      <strong>{value}</strong>
      {note ? <span>{note}</span> : null}
    </article>
  );
}

function getLatestRatings(ratings, start, end) {
  const latest = new Map();
  for (const rating of ratings) {
    if (!isInRange(rating.assessment_date, start, end)) continue;
    const current = latest.get(rating.life_area_id);
    if (!current || rating.assessment_date > current.assessment_date) {
      latest.set(rating.life_area_id, rating);
    }
  }
  return latest;
}

export default async function AnalyticsPage({ searchParams }) {
  const params = await searchParams;
  const today = getLocalIsoDate();
  const selectedCategory =
    typeof params.category === "string" &&
    analyticsCategories.some((category) => category.value === params.category)
      ? params.category
      : "all";
  let period;
  let periodError;
  try {
    period = getAnalyticsPeriod(
      {
        period: params.period,
        year: params.year,
        quarter: params.quarter,
        month: params.month,
        from: params.from,
        to: params.to,
      },
      today,
    );
  } catch {
    period = getAnalyticsPeriod({ period: "year" }, today);
    periodError = "Choose a valid period and date range.";
  }

  const queryStart = period.previousStart ?? period.start;
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) redirect("/login");

  const [
    tasksResult,
    habitsResult,
    habitCheckInsResult,
    routinesResult,
    routineCheckInsResult,
    goalsResult,
    milestonesResult,
    adminItemsResult,
    areasResult,
    ratingsResult,
    promisesResult,
    reviewsResult,
  ] = await Promise.all([
    fetchAllRows(() =>
      supabase
        .from("tasks")
        .select("scheduled_date, completed_at")
        .eq("user_id", userData.user.id)
        .gte("scheduled_date", queryStart)
        .lte("scheduled_date", period.end)
        .order("scheduled_date", { ascending: true })
        .order("id", { ascending: true }),
    ),
    supabase
      .from("habits")
      .select("id, is_active")
      .eq("user_id", userData.user.id),
    fetchAllRows(() =>
      supabase
        .from("habit_check_ins")
        .select("check_in_date, habit_id")
        .eq("user_id", userData.user.id)
        .gte("check_in_date", queryStart)
        .lte("check_in_date", period.end)
        .order("check_in_date", { ascending: true })
        .order("id", { ascending: true }),
    ),
    supabase
      .from("routines")
      .select("id, is_active")
      .eq("user_id", userData.user.id),
    fetchAllRows(() =>
      supabase
        .from("routine_step_check_ins")
        .select("check_in_date")
        .eq("user_id", userData.user.id)
        .gte("check_in_date", queryStart)
        .lte("check_in_date", period.end)
        .order("check_in_date", { ascending: true })
        .order("id", { ascending: true }),
    ),
    supabase
      .from("goals")
      .select("id, status, target_date, created_at")
      .eq("user_id", userData.user.id),
    fetchAllRows(() =>
      supabase
        .from("goal_milestones")
        .select("goal_id, target_date, completed_at")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
    ),
    fetchAllRows(() =>
      supabase
        .from("life_admin_items")
        .select("item_type, due_date, completed_at, last_completed_at")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
    ),
    supabase
      .from("life_areas")
      .select("id, title")
      .eq("user_id", userData.user.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    fetchAllRows(() =>
      supabase
        .from("life_area_ratings")
        .select("life_area_id, assessment_date, rating")
        .eq("user_id", userData.user.id)
        .lte("assessment_date", period.end)
        .order("assessment_date", { ascending: true })
        .order("id", { ascending: true }),
    ),
    fetchAllRows(() =>
      supabase
        .from("promises")
        .select("status, created_at, completed_date")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
    ),
    fetchAllRows(() =>
      supabase
        .from("reviews")
        .select("review_type, period_start")
        .eq("user_id", userData.user.id)
        .order("period_start", { ascending: true })
        .order("id", { ascending: true }),
    ),
  ]);

  const results = [
    tasksResult,
    habitsResult,
    habitCheckInsResult,
    routinesResult,
    routineCheckInsResult,
    goalsResult,
    milestonesResult,
    adminItemsResult,
    areasResult,
    ratingsResult,
    promisesResult,
    reviewsResult,
  ];
  const loadErrors = [
    "Task activity",
    "Habits",
    "Habit check-ins",
    "Routines",
    "Routine check-ins",
    "Goals",
    "Goal milestones",
    "Life admin",
    "Life areas",
    "Life area ratings",
    "Promises",
    "Reviews",
  ];
  const failedResult = results.findIndex((result) => result.error);
  if (failedResult !== -1) {
    throw new Error(
      `${loadErrors[failedResult]} could not be loaded for analytics. Please try again.`,
    );
  }

  const tasks = tasksResult.data ?? [];
  const habitCheckIns = habitCheckInsResult.data ?? [];
  const routines = routinesResult.data ?? [];
  const routineCheckIns = routineCheckInsResult.data ?? [];
  const goals = goalsResult.data ?? [];
  const milestones = milestonesResult.data ?? [];
  const adminItems = adminItemsResult.data ?? [];
  const areas = areasResult.data ?? [];
  const ratings = ratingsResult.data ?? [];
  const promises = promisesResult.data ?? [];
  const reviews = reviewsResult.data ?? [];

  const currentTasks = tasks.filter((task) =>
    isInRange(task.scheduled_date, period.start, period.end),
  );
  const previousTasks =
    period.previousStart && period.previousEnd
      ? tasks.filter((task) =>
          isInRange(task.scheduled_date, period.previousStart, period.previousEnd),
        )
      : [];
  const currentHabitCheckIns = habitCheckIns.filter((checkIn) =>
    isInRange(checkIn.check_in_date, period.start, period.end),
  );
  const previousHabitCheckIns =
    period.previousStart && period.previousEnd
      ? habitCheckIns.filter((checkIn) =>
          isInRange(checkIn.check_in_date, period.previousStart, period.previousEnd),
        )
      : [];
  const currentRoutineCheckIns = routineCheckIns.filter((checkIn) =>
    isInRange(checkIn.check_in_date, period.start, period.end),
  );
  const previousRoutineCheckIns =
    period.previousStart && period.previousEnd
      ? routineCheckIns.filter((checkIn) =>
          isInRange(checkIn.check_in_date, period.previousStart, period.previousEnd),
        )
      : [];
  const completedMilestones = milestones.filter((milestone) =>
    isInRange(milestone.completed_at, period.start, period.end),
  );
  const milestonesDue = milestones.filter((milestone) =>
    isInRange(milestone.target_date, period.start, period.end),
  );
  const currentAdminCompletions = adminItems.filter(
    (item) =>
      isInRange(item.completed_at, period.start, period.end) ||
      isInRange(item.last_completed_at, period.start, period.end),
  );
  const previousAdminCompletions =
    period.previousStart && period.previousEnd
      ? adminItems.filter(
          (item) =>
            isInRange(item.completed_at, period.previousStart, period.previousEnd) ||
            isInRange(item.last_completed_at, period.previousStart, period.previousEnd),
        )
      : [];
  const currentPromises = promises.filter((promise) =>
    isInRange(promise.created_at, period.start, period.end),
  );
  const previousPromises =
    period.previousStart && period.previousEnd
      ? promises.filter((promise) =>
          isInRange(
            promise.created_at,
            period.previousStart,
            period.previousEnd,
          ),
        )
      : [];
  const currentKeptPromises = promises.filter(
    (promise) =>
      promise.status === "Kept" &&
      isInRange(promise.completed_date, period.start, period.end),
  );
  const previousKeptPromises =
    period.previousStart && period.previousEnd
      ? promises.filter(
          (promise) =>
            promise.status === "Kept" &&
            isInRange(
              promise.completed_date,
              period.previousStart,
              period.previousEnd,
            ),
        )
      : [];
  const currentReviews = reviews.filter((review) =>
    isInRange(review.period_start, period.start, period.end),
  );
  const previousReviews =
    period.previousStart && period.previousEnd
      ? reviews.filter((review) =>
          isInRange(
            review.period_start,
            period.previousStart,
            period.previousEnd,
          ),
        )
      : [];
  const periodGoals = goals.filter(
    (goal) =>
      isInRange(goal.target_date, period.start, period.end) ||
      isInRange(goal.created_at, period.start, period.end),
  );
  const reviewTypes = ["weekly", "monthly", "quarterly", "annual"];
  const currentRatings = getLatestRatings(ratings, period.start, period.end);
  const previousRatings = period.previousStart
    ? getLatestRatings(ratings, period.previousStart, period.previousEnd)
    : new Map();
  const areaById = new Map(areas.map((area) => [area.id, area]));
  const taskCompletion = currentTasks.length
    ? Math.round(
        (currentTasks.filter((task) => task.completed_at).length /
          currentTasks.length) *
          100,
      )
    : null;
  const trend = getTaskBuckets(currentTasks, period);
  const activeHabitCount = (habitsResult.data ?? []).filter(
    (habit) => habit.is_active,
  ).length;
  const activeRoutineCount = routines.filter((routine) => routine.is_active).length;
  const category = selectedCategory;
  const show = (value) => category === "all" || category === value;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>A record of real progress</p>
        <h1>Analytics</h1>
        <p>Insights come from what you have actually recorded in LIFE OS.</p>
      </header>

      <form className={styles.filters} action="/analytics" method="get">
        <div className={styles.field}>
          <label htmlFor="analytics-period">Period</label>
          <select
            id="analytics-period"
            name="period"
            defaultValue={period.period}
          >
            <option value="year">Year</option>
            <option value="quarter">Quarter</option>
            <option value="month">Month</option>
            <option value="custom">Custom date range</option>
          </select>
        </div>
        {period.period === "year" || period.period === "quarter" ? (
          <div className={styles.field}>
            <label htmlFor="analytics-year">Year</label>
            <input
              id="analytics-year"
              name="year"
              type="number"
              min="1000"
              max="9999"
              defaultValue={period.start.slice(0, 4)}
            />
          </div>
        ) : null}
        {period.period === "quarter" ? (
          <div className={styles.field}>
            <label htmlFor="analytics-quarter">Quarter</label>
            <select
              id="analytics-quarter"
              name="quarter"
              defaultValue={Math.floor(
                (Number(period.start.slice(5, 7)) - 1) / 3,
              ) + 1}
            >
              {[1, 2, 3, 4].map((quarter) => (
                <option key={quarter} value={quarter}>
                  Q{quarter}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {period.period === "month" ? (
          <div className={styles.field}>
            <label htmlFor="analytics-month">Month</label>
            <input
              id="analytics-month"
              name="month"
              type="month"
              defaultValue={period.start.slice(0, 7)}
            />
          </div>
        ) : null}
        {period.period === "custom" ? (
          <>
            <div className={styles.field}>
              <label htmlFor="analytics-from">From</label>
              <input
                id="analytics-from"
                name="from"
                type="date"
                defaultValue={typeof params.from === "string" ? params.from : ""}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="analytics-to">To</label>
              <input
                id="analytics-to"
                name="to"
                type="date"
                defaultValue={typeof params.to === "string" ? params.to : ""}
              />
            </div>
          </>
        ) : null}
        <div className={styles.field}>
          <label htmlFor="analytics-category">Category</label>
          <select
            id="analytics-category"
            name="category"
            defaultValue={selectedCategory}
          >
            {analyticsCategories.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button className={styles.filterButton} type="submit">
          Apply filters
        </button>
      </form>

      {periodError ? (
        <p className={styles.notice} role="alert">
          {periodError} Showing the current year instead.
        </p>
      ) : null}
      <p className={styles.periodLabel}>
        {period.label}: {period.start} to {period.end}
      </p>

      {show("daily") ? (
        <section className={styles.section} aria-labelledby="daily-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Planned work, recorded</p>
              <h2 id="daily-title">Daily completion</h2>
            </div>
            <span>{currentTasks.length} tasks planned</span>
          </div>
          <div className={styles.metrics}>
            <Metric
              label="Tasks completed"
              value={`${currentTasks.filter((task) => task.completed_at).length} / ${currentTasks.length}`}
              note={taskCompletion === null ? "No task data in this period." : `${taskCompletion}% of planned tasks`}
            />
            <Metric
              label="Previous period"
              value={
                period.previousStart
                  ? `${previousTasks.filter((task) => task.completed_at).length} / ${previousTasks.length}`
                  : "Not available"
              }
              note={period.previousStart ? "Completed / planned tasks" : undefined}
            />
          </div>
          {trend.some((bucket) => bucket.planned > 0) ? (
            <div className={styles.chart} aria-label="Task completion by date">
              {trend.map((bucket) => (
                <div
                  className={styles.barColumn}
                  key={bucket.key}
                  aria-label={`${bucket.label}: ${bucket.completed} of ${bucket.planned} tasks completed`}
                >
                  <span className={styles.barCount}>
                    {bucket.planned > 0 ? bucket.completed : ""}
                  </span>
                  <div className={styles.barTrack}>
                    <span
                      className={styles.bar}
                      style={{
                        height: `${
                          bucket.planned
                            ? (bucket.completed / bucket.planned) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className={styles.barLabel}>{bucket.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.emptyState}>
              No tasks were planned in this period, so there is no completion
              rate to calculate.
            </p>
          )}
        </section>
      ) : null}

      {show("goals") ? (
        <section className={styles.section} aria-labelledby="goals-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Milestones and goals</p>
              <h2 id="goals-title">Goal progress</h2>
            </div>
          </div>
          <div className={styles.metrics}>
            <Metric
              label="Goals started or targeted in this period"
              value={periodGoals.length}
            />
            <Metric label="Completed milestones" value={completedMilestones.length} note={`of ${milestonesDue.length} due in this period`} />
            <Metric
              label="Currently completed goals"
              value={periodGoals.filter((goal) => goal.status === "completed").length}
              note="Saved status for goals in this period"
            />
          </div>
        </section>
      ) : null}

      {show("habits") ? (
        <section className={styles.section} aria-labelledby="habits-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Check-ins recorded</p>
              <h2 id="habits-title">Habit consistency</h2>
            </div>
          </div>
          <div className={styles.metrics}>
            <Metric label="Habit check-ins" value={currentHabitCheckIns.length} note={`${activeHabitCount} active habits`} />
            <Metric label="Previous period" value={period.previousStart ? previousHabitCheckIns.length : "Not available"} note={period.previousStart ? "Check-ins recorded" : undefined} />
            <Metric label="Days with a check-in" value={new Set(currentHabitCheckIns.map((checkIn) => checkIn.check_in_date)).size} />
          </div>
          <p className={styles.note}>
            Habits do not currently have a saved schedule, so no adherence
            percentage is estimated.
          </p>
        </section>
      ) : null}

      {show("routines") ? (
        <section className={styles.section} aria-labelledby="routines-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Routine steps checked off</p>
              <h2 id="routines-title">Routine consistency</h2>
            </div>
          </div>
          <div className={styles.metrics}>
            <Metric label="Step check-ins" value={currentRoutineCheckIns.length} note={`${activeRoutineCount} active routines`} />
            <Metric label="Previous period" value={period.previousStart ? previousRoutineCheckIns.length : "Not available"} note={period.previousStart ? "Step check-ins" : undefined} />
            <Metric label="Days with routine activity" value={new Set(currentRoutineCheckIns.map((checkIn) => checkIn.check_in_date)).size} />
          </div>
          <p className={styles.note}>
            Routine schedules are flexible, so this counts saved check-ins
            rather than assigning a target rate.
          </p>
        </section>
      ) : null}

      {show("life-admin") ? (
        <section className={styles.section} aria-labelledby="admin-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Saved life admin activity</p>
              <h2 id="admin-title">Life admin</h2>
            </div>
          </div>
          <div className={styles.metrics}>
            <Metric
              label="Items with completion recorded"
              value={currentAdminCompletions.length}
              note="Recurring items show their most recent completion."
            />
            <Metric label="Previous period" value={period.previousStart ? previousAdminCompletions.length : "Not available"} />
          </div>
        </section>
      ) : null}

      {show("wheel") ? (
        <section className={styles.section} aria-labelledby="wheel-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Self-assessed, never inferred</p>
              <h2 id="wheel-title">Wheel of Life categories</h2>
            </div>
          </div>
          {currentRatings.size > 0 ? (
            <ul className={styles.ratingList}>
              {[...currentRatings.entries()].map(([areaId, rating]) => {
                const previous = previousRatings.get(areaId);
                const area = areaById.get(areaId);
                return (
                  <li key={areaId}>
                    <span>{area?.title ?? "Life area"}</span>
                    <strong>{rating.rating}/10</strong>
                    <small>
                      {previous
                        ? `${rating.rating - previous.rating > 0 ? "+" : ""}${rating.rating - previous.rating} from previous period`
                        : "No comparison rating"}
                    </small>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={styles.emptyState}>
              No Wheel of Life ratings were saved in this period.
            </p>
          )}
        </section>
      ) : null}

      {show("promises") ? (
        <section className={styles.section} aria-labelledby="reflection-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Commitments recorded and kept</p>
              <h2 id="reflection-title">Promise ledger</h2>
            </div>
          </div>
          <div className={styles.metrics}>
            <Metric
              label="Commitments added"
              value={currentPromises.length}
              note={
                period.previousStart
                  ? `${previousPromises.length} in the previous period`
                  : undefined
              }
            />
            <Metric
              label="Commitments kept"
              value={currentKeptPromises.length}
              note={
                period.previousStart
                  ? `${previousKeptPromises.length} kept in the previous period`
                  : "Counted by the saved completion date"
              }
            />
            <Metric
              label="In progress now"
              value={promises.filter((promise) => promise.status === "In progress").length}
              note="Current saved status"
            />
          </div>
        </section>
      ) : null}

      {show("reviews") ? (
        <section className={styles.section} aria-labelledby="reviews-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Saved reflection periods</p>
              <h2 id="reviews-title">Reset Room reviews</h2>
            </div>
          </div>
          <div className={styles.metrics}>
            <Metric
              label="Reviews saved"
              value={currentReviews.length}
              note={
                period.previousStart
                  ? `${previousReviews.length} in the previous period`
                  : undefined
              }
            />
            {reviewTypes.map((reviewType) => (
              <Metric
                key={reviewType}
                label={`${reviewType[0].toUpperCase()}${reviewType.slice(1)} reviews`}
                value={
                  currentReviews.filter(
                    (review) => review.review_type === reviewType,
                  ).length
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      {selectedCategory === "all" ? (
        <section className={styles.section} aria-labelledby="not-tracked-title">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>No assumptions</p>
              <h2 id="not-tracked-title">Not tracked yet</h2>
            </div>
          </div>
          <p className={styles.note}>
            Learning hours, coding progress, project counts, workouts and
            strength, income and expenses, job applications and interviews,
            client outreach and wins, and Instagram growth do not have
            structured tracking yet. Free-text review answers are not converted
            into metrics.
          </p>
        </section>
      ) : null}
    </div>
  );
}
