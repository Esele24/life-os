import { redirect } from "next/navigation";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import GoalItem from "@/components/goals/GoalItem";
import NewGoalForm from "@/components/goals/NewGoalForm";
import styles from "./goals.module.css";

export const metadata = { title: "Goals" };

export default async function GoalsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) {
    redirect("/login");
  }

  const [goalsResult, milestonesResult] = await Promise.all([
    supabase
      .from("goals")
      .select("id, title, why, target_date, status, created_at, updated_at")
      .eq("user_id", userData.user.id)
      .order("target_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
    supabase
      .from("goal_milestones")
      .select(
        "id, goal_id, title, target_date, completed_at, created_at, updated_at",
      )
      .eq("user_id", userData.user.id)
      .order("target_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
  ]);

  if (goalsResult.error) {
    throw new Error("Your goals could not be loaded. Please try again.");
  }
  if (milestonesResult.error) {
    throw new Error("Your goal milestones could not be loaded. Please try again.");
  }

  const goals = goalsResult.data ?? [];
  const milestonesByGoal = new Map();

  for (const milestone of milestonesResult.data ?? []) {
    const milestones = milestonesByGoal.get(milestone.goal_id) ?? [];
    milestones.push(milestone);
    milestonesByGoal.set(milestone.goal_id, milestones);
  }

  const activeGoals = goals.filter((goal) => goal.status === "active");
  const completedGoals = goals.filter((goal) => goal.status === "completed");
  const archivedGoals = goals.filter((goal) => goal.status === "archived");

  function renderGoal(goal) {
    return (
      <GoalItem
        key={goal.id}
        goal={goal}
        milestones={milestonesByGoal.get(goal.id) ?? []}
      />
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.sectionLabel}>Your bigger direction</p>
        <h1>Goals, made concrete.</h1>
        <p>
          Give each goal a reason, a target date if you have one, and milestones
          you can actually complete.
        </p>
      </header>

      <section className={styles.createPanel} aria-labelledby="create-heading">
        <div>
          <p className={styles.sectionLabel}>Start with what matters</p>
          <h2 id="create-heading">What do you want to make happen?</h2>
        </div>
        <NewGoalForm />
      </section>

      <section className={styles.goalsPanel} aria-labelledby="active-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.sectionLabel}>Work toward these</p>
            <h2 id="active-heading">Active goals</h2>
          </div>
          <span className={styles.goalCount}>
            {activeGoals.length} {activeGoals.length === 1 ? "goal" : "goals"}
          </span>
        </div>

        {activeGoals.length > 0 ? (
          <div className={styles.goalList}>{activeGoals.map(renderGoal)}</div>
        ) : (
          <p className={styles.emptyState}>
            No active goals yet. Start with one outcome that matters to you.
          </p>
        )}
      </section>

      {completedGoals.length > 0 ? (
        <section className={styles.goalsPanel} aria-labelledby="completed-heading">
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.sectionLabel}>Recognize what you finished</p>
              <h2 id="completed-heading">Completed goals</h2>
            </div>
          </div>
          <div className={styles.goalList}>{completedGoals.map(renderGoal)}</div>
        </section>
      ) : null}

      {archivedGoals.length > 0 ? (
        <details className={styles.archivedPanel}>
          <summary>Archived goals ({archivedGoals.length})</summary>
          <div className={styles.goalList}>{archivedGoals.map(renderGoal)}</div>
        </details>
      ) : null}
    </div>
  );
}
