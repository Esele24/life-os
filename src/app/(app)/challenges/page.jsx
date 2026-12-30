import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ChallengeItem from "@/components/challenges/ChallengeItem";
import NewChallengeForm from "@/components/challenges/NewChallengeForm";
import LocalTodayRedirect from "@/components/daily/LocalTodayRedirect";
import { isIsoDate, shiftIsoDate } from "@/lib/dates.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./challenges.module.css";

export const metadata = { title: "Challenges" };

function formatChallengeDate(value, options = {}) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${value}T12:00:00.000Z`));
}

export default async function ChallengesPage({ searchParams }) {
  const params = await searchParams;
  const date = params.date;

  if (date === undefined) {
    return <LocalTodayRedirect path="/challenges" label="challenges" />;
  }

  if (typeof date !== "string" || !isIsoDate(date)) {
    return (
      <section className={styles.invalidDate}>
        <p className={styles.sectionLabel}>Challenge practice</p>
        <h1>Choose a valid date.</h1>
        <p>The date in this link is not a real calendar day.</p>
        <Link href="/challenges">Open today’s challenges</Link>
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

  const [challengesResult, goalsResult] = await Promise.all([
    supabase
      .from("challenges")
      .select(
        "id, title, why, start_date, end_date, status, created_at, updated_at",
      )
      .eq("user_id", userData.user.id)
      .order("start_date", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("goals")
      .select("id, title, status")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: true }),
  ]);

  if (challengesResult.error) {
    throw new Error("Your challenges could not be loaded. Please try again.");
  }
  if (goalsResult.error) {
    throw new Error("Your goals could not be loaded. Please try again.");
  }

  const challenges = challengesResult.data ?? [];
  let checkIns = [];
  let goalLinks = [];

  if (challenges.length > 0) {
    const challengeIds = challenges.map(({ id }) => id);
    const [checkInsResult, goalLinksResult] = await Promise.all([
      supabase
        .from("challenge_check_ins")
        .select("challenge_id, check_in_date")
        .eq("user_id", userData.user.id)
        .in("challenge_id", challengeIds)
        .order("check_in_date", { ascending: true }),
      supabase
        .from("challenge_goal_links")
        .select("challenge_id, goal_id")
        .eq("user_id", userData.user.id)
        .in("challenge_id", challengeIds),
    ]);

    if (checkInsResult.error) {
      throw new Error("Challenge check-ins could not be loaded. Please try again.");
    }
    if (goalLinksResult.error) {
      throw new Error("Challenge goal links could not be loaded. Please try again.");
    }
    checkIns = checkInsResult.data ?? [];
    goalLinks = goalLinksResult.data ?? [];
  }

  const goals = goalsResult.data ?? [];
  const goalsById = new Map(goals.map((goal) => [goal.id, goal]));
  const checkInsByChallenge = new Map();
  const goalByChallenge = new Map();

  for (const checkIn of checkIns) {
    const items = checkInsByChallenge.get(checkIn.challenge_id) ?? [];
    items.push(checkIn);
    checkInsByChallenge.set(checkIn.challenge_id, items);
  }
  for (const link of goalLinks) {
    const goal = goalsById.get(link.goal_id);
    if (goal) {
      goalByChallenge.set(link.challenge_id, goal);
    }
  }

  const activeGoals = goals.filter((goal) => goal.status === "active");
  const activeChallenges = challenges.filter(
    (challenge) => challenge.status === "active",
  );
  const completedChallenges = challenges.filter(
    (challenge) => challenge.status === "completed",
  );
  const archivedChallenges = challenges.filter(
    (challenge) => challenge.status === "archived",
  );
  const previousDate = shiftIsoDate(date, -1);
  const nextDate = shiftIsoDate(date, 1);

  function renderChallenge(challenge) {
    return (
      <ChallengeItem
        key={challenge.id}
        challenge={challenge}
        checkIns={checkInsByChallenge.get(challenge.id) ?? []}
        checkInDate={date}
        linkedGoal={goalByChallenge.get(challenge.id) ?? null}
        activeGoals={activeGoals}
      />
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.sectionLabel}>Try something with intention</p>
          <h1>Challenges, one check-in at a time.</h1>
          <p>
            Set a clear time frame, record the days you show up, and connect a
            challenge to a goal when it helps.
          </p>
        </div>
        <div className={styles.dateControls}>
          <nav className={styles.dayLinks} aria-label="Choose challenge date">
            <Link
              className={styles.dayLink}
              href={`/challenges?date=${previousDate}`}
              aria-label={`Previous day: ${formatChallengeDate(previousDate)}`}
            >
              <ChevronLeft size={17} aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link className={styles.todayLink} href="/challenges">
              Today
            </Link>
            <Link
              className={styles.dayLink}
              href={`/challenges?date=${nextDate}`}
              aria-label={`Next day: ${formatChallengeDate(nextDate)}`}
            >
              <span>Next</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </nav>
          <form className={styles.dateForm} action="/challenges" method="get">
            <label htmlFor="challenge-date">Check-ins for</label>
            <div className={styles.dateInputGroup}>
              <input
                id="challenge-date"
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
          <p className={styles.sectionLabel}>Choose your time frame</p>
          <h2 id="create-heading">What challenge do you want to take on?</h2>
        </div>
        <p className={styles.formNote}>
          You can record one check-in per day between the start and end dates.
        </p>
        <NewChallengeForm />
      </section>

      <section className={styles.challengesPanel} aria-labelledby="active-heading">
        <div className={styles.panelHeading}>
          <div>
            <p className={styles.sectionLabel}>
              For {formatChallengeDate(date)}
            </p>
            <h2 id="active-heading">Your active challenges</h2>
          </div>
          <span className={styles.challengeCount}>
            {activeChallenges.length}{" "}
            {activeChallenges.length === 1 ? "challenge" : "challenges"}
          </span>
        </div>

        {activeChallenges.length > 0 ? (
          <ul className={styles.challengeList}>
            {activeChallenges.map(renderChallenge)}
          </ul>
        ) : (
          <p className={styles.emptyState}>
            No active challenges yet. Create one above to begin.
          </p>
        )}
      </section>

      {completedChallenges.length > 0 ? (
        <section
          className={styles.challengesPanel}
          aria-labelledby="completed-heading"
        >
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.sectionLabel}>Keep a record of what you did</p>
              <h2 id="completed-heading">Completed challenges</h2>
            </div>
          </div>
          <ul className={styles.challengeList}>
            {completedChallenges.map(renderChallenge)}
          </ul>
        </section>
      ) : null}

      {archivedChallenges.length > 0 ? (
        <details className={styles.archivedPanel}>
          <summary>Archived challenges ({archivedChallenges.length})</summary>
          <ul className={styles.challengeList}>
            {archivedChallenges.map(renderChallenge)}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
