import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import AddGoalToQuarterForm from "@/components/quarters/AddGoalToQuarterForm";
import QuarterFocusForm from "@/components/quarters/QuarterFocusForm";
import QuarterGoalItem from "@/components/quarters/QuarterGoalItem";
import { getGoalProgress } from "@/lib/goals.mjs";
import {
  getQuarterBounds,
  MAX_QUARTER_YEAR,
  MIN_QUARTER_YEAR,
  shiftQuarter,
} from "@/lib/quarters.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./quarters.module.css";

export const metadata = { title: "Quarter Planning" };

function getSelection(params) {
  const yearValue = params.year ?? "2027";
  const quarterValue = params.quarter ?? "1";

  if (
    typeof yearValue !== "string" ||
    !/^\d{4}$/.test(yearValue) ||
    typeof quarterValue !== "string" ||
    !/^[1-4]$/.test(quarterValue)
  ) {
    return null;
  }

  const year = Number(yearValue);
  const quarter = Number(quarterValue);
  if (year < MIN_QUARTER_YEAR || year > MAX_QUARTER_YEAR) {
    return null;
  }

  return { year, quarter, ...getQuarterBounds(year, quarter) };
}

function formatQuarterDate(value, options) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function quarterPath(year, quarter) {
  return `/quarters?year=${year}&quarter=${quarter}`;
}

export default async function QuartersPage({ searchParams }) {
  const params = await searchParams;
  const selection = getSelection(params);

  if (!selection) {
    return (
      <section className={styles.invalid}>
        <p className={styles.sectionLabel}>Quarter planning</p>
        <h1>Choose a valid quarter.</h1>
        <p>Use a year from 2000 to 2100 and a quarter from 1 to 4.</p>
        <Link href="/quarters">Open 2027 Q1</Link>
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

  const [planResult, goalsResult] = await Promise.all([
    supabase
      .from("quarter_plans")
      .select("id, focus, updated_at")
      .eq("user_id", userData.user.id)
      .eq("year", selection.year)
      .eq("quarter_number", selection.quarter)
      .maybeSingle(),
    supabase
      .from("goals")
      .select("id, title, target_date, status, created_at")
      .eq("user_id", userData.user.id)
      .order("target_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
  ]);

  if (planResult.error) {
    throw new Error("The quarter plan could not be loaded. Please try again.");
  }
  if (goalsResult.error) {
    throw new Error("Your goals could not be loaded. Please try again.");
  }

  const quarterPlan = planResult.data;
  let assignments = [];

  if (quarterPlan) {
    const { data, error } = await supabase
      .from("quarter_goals")
      .select("goal_id")
      .eq("user_id", userData.user.id)
      .eq("quarter_plan_id", quarterPlan.id)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error("The quarter goals could not be loaded. Please try again.");
    }
    assignments = data ?? [];
  }

  const goals = goalsResult.data ?? [];
  const goalsById = new Map(goals.map((goal) => [goal.id, goal]));
  const assignedGoalIds = new Set(assignments.map(({ goal_id }) => goal_id));
  const selectedGoals = assignments
    .map(({ goal_id }) => goalsById.get(goal_id))
    .filter(Boolean);
  const availableGoals = goals.filter(
    (goal) => goal.status === "active" && !assignedGoalIds.has(goal.id),
  );
  let quarterMilestones = [];

  if (selectedGoals.length > 0) {
    const { data, error } = await supabase
      .from("goal_milestones")
      .select("id, goal_id, title, target_date, completed_at, updated_at")
      .eq("user_id", userData.user.id)
      .in(
        "goal_id",
        selectedGoals.map(({ id }) => id),
      )
      .gte("target_date", selection.startDate)
      .lte("target_date", selection.endDate)
      .order("target_date", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error("Quarter milestones could not be loaded. Please try again.");
    }
    quarterMilestones = data ?? [];
  }

  const milestonesByGoal = new Map();
  for (const milestone of quarterMilestones) {
    const milestones = milestonesByGoal.get(milestone.goal_id) ?? [];
    milestones.push(milestone);
    milestonesByGoal.set(milestone.goal_id, milestones);
  }

  const quarterProgress = getGoalProgress(quarterMilestones);
  const previousQuarter =
    selection.year > MIN_QUARTER_YEAR || selection.quarter > 1
      ? shiftQuarter(selection.year, selection.quarter, -1)
      : null;
  const nextQuarter =
    selection.year < MAX_QUARTER_YEAR || selection.quarter < 4
      ? shiftQuarter(selection.year, selection.quarter, 1)
      : null;
  const quarterLabel = `Q${selection.quarter} ${selection.year}`;
  const formattedRange = `${formatQuarterDate(selection.startDate, {
    day: "numeric",
    month: "long",
  })} – ${formatQuarterDate(selection.endDate, {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.sectionLabel}>Plan with a season in mind</p>
          <h1>Quarter planning</h1>
          <p>
            Choose the goals that matter now, then track the milestones due
            during this quarter.
          </p>
        </div>
        <div className={styles.quarterControls}>
          <nav className={styles.quarterLinks} aria-label="Choose a quarter">
            {previousQuarter ? (
              <Link
                className={styles.quarterLink}
                href={quarterPath(previousQuarter.year, previousQuarter.quarter)}
                aria-label={`Previous quarter: Q${previousQuarter.quarter} ${previousQuarter.year}`}
              >
                <ChevronLeft size={17} aria-hidden="true" />
                <span>Previous</span>
              </Link>
            ) : (
              <span className={styles.disabledQuarterLink}>Previous</span>
            )}
            {nextQuarter ? (
              <Link
                className={styles.quarterLink}
                href={quarterPath(nextQuarter.year, nextQuarter.quarter)}
                aria-label={`Next quarter: Q${nextQuarter.quarter} ${nextQuarter.year}`}
              >
                <span>Next</span>
                <ChevronRight size={17} aria-hidden="true" />
              </Link>
            ) : (
              <span className={styles.disabledQuarterLink}>Next</span>
            )}
          </nav>
          <form className={styles.quarterForm} action="/quarters" method="get">
            <label htmlFor="quarter-year">Open a quarter</label>
            <div className={styles.quarterFormFields}>
              <input
                id="quarter-year"
                name="year"
                type="number"
                min={MIN_QUARTER_YEAR}
                max={MAX_QUARTER_YEAR}
                defaultValue={selection.year}
                required
              />
              <select
                name="quarter"
                aria-label="Quarter number"
                defaultValue={selection.quarter}
              >
                <option value="1">Q1</option>
                <option value="2">Q2</option>
                <option value="3">Q3</option>
                <option value="4">Q4</option>
              </select>
              <button type="submit">Open</button>
            </div>
          </form>
        </div>
      </header>

      <section className={styles.quarterHeading} aria-labelledby="quarter-heading">
        <div>
          <p className={styles.sectionLabel}>Your selected quarter</p>
          <h2 id="quarter-heading">{quarterLabel}</h2>
        </div>
        <p className={styles.range}>{formattedRange}</p>
      </section>

      <section className={styles.focusPanel} aria-labelledby="focus-heading">
        <div>
          <p className={styles.sectionLabel}>Set a direction</p>
          <h2 id="focus-heading">What matters most this quarter?</h2>
        </div>
        <QuarterFocusForm
          year={selection.year}
          quarter={selection.quarter}
          focus={quarterPlan?.focus ?? ""}
          updatedAt={quarterPlan?.updated_at ?? ""}
        />
      </section>

      <section className={styles.summaryPanel} aria-label="Quarter progress">
        <div className={styles.summaryItem}>
          <span>Goals in this quarter</span>
          <strong>{selectedGoals.length}</strong>
        </div>
        <div className={styles.summaryItem}>
          <span>Milestones due this quarter</span>
          {quarterProgress.total > 0 ? (
            <>
              <strong>
                {quarterProgress.completed} of {quarterProgress.total}
              </strong>
              <progress
                className={styles.summaryProgress}
                value={quarterProgress.completed}
                max={quarterProgress.total}
                aria-label={`${quarterProgress.completed} of ${quarterProgress.total} milestones due this quarter complete`}
              />
            </>
          ) : (
            <p>No dated milestones yet</p>
          )}
        </div>
      </section>

      <section className={styles.goalsPanel} aria-labelledby="goals-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.sectionLabel}>Make room for what matters</p>
            <h2 id="goals-heading">Goals for {quarterLabel}</h2>
          </div>
        </div>

        {selectedGoals.length > 0 ? (
          <div className={styles.goalList}>
            {selectedGoals.map((goal) => (
              <QuarterGoalItem
                key={goal.id}
                goal={goal}
                milestones={milestonesByGoal.get(goal.id) ?? []}
                year={selection.year}
                quarter={selection.quarter}
                startDate={selection.startDate}
                endDate={selection.endDate}
              />
            ))}
          </div>
        ) : (
          <p className={styles.emptyState}>
            No goals are assigned to this quarter yet. Add an active goal below
            to start shaping the plan.
          </p>
        )}

        <div className={styles.assignPanel}>
          <h3>Add a goal to this quarter</h3>
          {availableGoals.length > 0 ? (
            <AddGoalToQuarterForm
              year={selection.year}
              quarter={selection.quarter}
              goals={availableGoals}
            />
          ) : (
            <p className={styles.assignEmpty}>
              {goals.some((goal) => goal.status === "active")
                ? "All active goals are already in this quarter."
                : "Create an active goal before adding it here."}{" "}
              <Link href="/goals">Go to Goals</Link>
            </p>
          )}
        </div>

        <p className={styles.measureNote}>
          Quarter progress counts only milestones whose target dates fall in
          this quarter. Completing one updates the goal’s history as well.
        </p>
      </section>
    </div>
  );
}
