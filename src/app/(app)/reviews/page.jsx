import Link from "next/link";
import { redirect } from "next/navigation";
import ReviewForm from "@/components/reviews/ReviewForm";
import {
  formatReviewPeriod,
  normalizeReviewPeriod,
  REVIEW_DEFINITIONS,
  REVIEW_TYPES,
  shiftReviewPeriod,
} from "@/lib/reviews.mjs";
import { getLocalIsoDate } from "@/lib/dates.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./reviews.module.css";

export const metadata = { title: "Reset Room" };

function reviewPath(type, periodStart) {
  return `/reviews?type=${type}&periodStart=${periodStart}`;
}

function formatShortPeriod(type, periodStart) {
  return formatReviewPeriod(type, periodStart);
}

function getAnswersForReview(type, answers) {
  return Object.fromEntries(
    REVIEW_DEFINITIONS[type].groups.flatMap((group) =>
      group.questions.map(({ key }) => [
        key,
        typeof answers?.[key] === "string" ? answers[key] : "",
      ]),
    ),
  );
}

export default async function ReviewsPage({ searchParams }) {
  const params = await searchParams;
  const type = params.type ?? "weekly";
  const today = getLocalIsoDate();
  const requestedPeriod = params.periodStart ?? today;
  const periodStart =
    typeof type === "string" && typeof requestedPeriod === "string"
      ? normalizeReviewPeriod(type, requestedPeriod)
      : null;

  if (!periodStart || !REVIEW_TYPES.includes(type)) {
    return (
      <section className={styles.invalid}>
        <p className={styles.sectionLabel}>Reset Room</p>
        <h1>Choose a valid review period.</h1>
        <p>Open a weekly, monthly, quarterly, or annual review.</p>
        <Link href="/reviews">Start this week’s review</Link>
      </section>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) redirect("/login");

  const [currentResult, previousResult] = await Promise.all([
    supabase
      .from("reviews")
      .select("answers")
      .eq("user_id", userData.user.id)
      .eq("review_type", type)
      .eq("period_start", periodStart)
      .maybeSingle(),
    supabase
      .from("reviews")
      .select("period_start, answers")
      .eq("user_id", userData.user.id)
      .eq("review_type", type)
      .lt("period_start", periodStart)
      .order("period_start", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (currentResult.error) {
    throw new Error("Your review could not be loaded. Please try again.");
  }
  if (previousResult.error) {
    throw new Error("Your earlier review could not be loaded. Please try again.");
  }

  const definition = REVIEW_DEFINITIONS[type];
  const previousPeriod = shiftReviewPeriod(type, periodStart, -1);
  const nextPeriod = shiftReviewPeriod(type, periodStart, 1);
  const currentAnswers = getAnswersForReview(
    type,
    currentResult.data?.answers,
  );
  const previousAnswers = getAnswersForReview(
    type,
    previousResult.data?.answers,
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.intro}>
          <p className={styles.sectionLabel}>A little room to reset</p>
          <h1>Reset Room</h1>
          <p>
            Look back without turning it into a scorecard. Keep what you learn
            and use it to shape what comes next.
          </p>
        </div>
        <nav className={styles.reviewTypes} aria-label="Review frequency">
          {REVIEW_TYPES.map((reviewType) => (
            <Link
              key={reviewType}
              className={reviewType === type ? styles.activeType : styles.typeLink}
              href={reviewPath(reviewType, today)}
              aria-current={reviewType === type ? "page" : undefined}
            >
              {REVIEW_DEFINITIONS[reviewType].label}
            </Link>
          ))}
        </nav>
      </header>

      <section className={styles.periodBar} aria-label="Selected review period">
        <div className={styles.periodTitle}>
          <p className={styles.sectionLabel}>{definition.label} review</p>
          <h2>{formatShortPeriod(type, periodStart)}</h2>
        </div>
        <nav className={styles.periodLinks} aria-label="Move between periods">
          <Link href={reviewPath(type, previousPeriod)}>Previous</Link>
          <Link href={reviewPath(type, today)}>Current period</Link>
          <Link href={reviewPath(type, nextPeriod)}>Next</Link>
        </nav>
        <form className={styles.periodForm} action="/reviews" method="get">
          <input type="hidden" name="type" value={type} />
          <label htmlFor="review-period">Open a period</label>
          <div>
            <input
              id="review-period"
              name="periodStart"
              type="date"
              defaultValue={periodStart}
            />
            <button type="submit">Open</button>
          </div>
        </form>
      </section>

      <div className={styles.workspace}>
        <ReviewForm
          type={type}
          periodStart={periodStart}
          groups={definition.groups}
          answers={currentAnswers}
        />

        <aside className={styles.comparison} aria-labelledby="comparison-heading">
          <p className={styles.sectionLabel}>A thread to follow</p>
          <h2 id="comparison-heading">Earlier reflections</h2>
          {previousResult.data ? (
            <>
              <p className={styles.comparisonDate}>
                Saved {formatShortPeriod(type, previousResult.data.period_start)}
              </p>
              <p className={styles.comparisonIntro}>
                Your latest earlier {definition.label.toLowerCase()} review, shown
                beside this period. There are no scores—just your own words.
              </p>
              <dl className={styles.comparisonList}>
                {definition.groups.flatMap((group) =>
                  group.questions.map(({ key, label }) => {
                    const earlier = previousAnswers[key]?.trim();
                    const current = currentAnswers[key]?.trim();
                    if (!earlier && !current) return null;
                    return (
                      <div className={styles.comparisonEntry} key={key}>
                        <dt>{label}</dt>
                        <dd>
                          <span>Earlier</span>
                          <p>{earlier || "No answer saved."}</p>
                        </dd>
                        <dd>
                          <span>This period</span>
                          <p>{current || "Not answered yet."}</p>
                        </dd>
                      </div>
                    );
                  }),
                )}
              </dl>
            </>
          ) : (
            <p className={styles.emptyComparison}>
              Your earlier {definition.label.toLowerCase()} review will appear
              here after you save one. This space only uses answers you have
              actually recorded.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
