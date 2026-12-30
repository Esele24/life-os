import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import LifeAreaCard from "@/components/wheel/LifeAreaCard";
import NewLifeAreaForm from "@/components/wheel/NewLifeAreaForm";
import WheelChart from "@/components/wheel/WheelChart";
import LocalTodayRedirect from "@/components/daily/LocalTodayRedirect";
import { isIsoDate, shiftIsoDate } from "@/lib/dates.mjs";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./wheel.module.css";

export const metadata = { title: "Wheel of Life" };

function formatAssessmentDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

export default async function WheelPage({ searchParams }) {
  const params = await searchParams;
  const date = params.date;

  if (date === undefined) {
    return <LocalTodayRedirect path="/wheel" label="your wheel" />;
  }
  if (typeof date !== "string" || !isIsoDate(date)) {
    return (
      <section className={styles.invalidDate}>
        <p className={styles.sectionLabel}>Wheel of Life</p>
        <h1>Choose a valid date.</h1>
        <p>The date in this link is not a real calendar day.</p>
        <Link href="/wheel">Open today’s wheel</Link>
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

  const areasResult = await supabase
    .from("life_areas")
    .select("id, title, sort_order, created_at, updated_at")
    .eq("user_id", userData.user.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (areasResult.error) {
    throw new Error("Your life areas could not be loaded. Please try again.");
  }

  const areas = areasResult.data ?? [];
  let ratings = [];
  if (areas.length > 0) {
    const ratingsResult = await supabase
      .from("life_area_ratings")
      .select("life_area_id, rating, note, updated_at")
      .eq("user_id", userData.user.id)
      .eq("assessment_date", date)
      .in(
        "life_area_id",
        areas.map(({ id }) => id),
      );

    if (ratingsResult.error) {
      throw new Error("Your ratings could not be loaded. Please try again.");
    }
    ratings = ratingsResult.data ?? [];
  }

  const ratingsByArea = new Map(
    ratings.map((rating) => [rating.life_area_id, rating]),
  );
  const previousDate = shiftIsoDate(date, -1);
  const nextDate = shiftIsoDate(date, 1);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.intro}>
          <p className={styles.sectionLabel}>Make space for the whole picture</p>
          <h1>Wheel of Life</h1>
          <p>
            Choose the areas that matter to you, then record how each one feels
            on a particular day. Your ratings stay yours.
          </p>
        </div>
        <div className={styles.dateControls}>
          <nav className={styles.dayLinks} aria-label="Choose assessment date">
            <Link
              className={styles.dayLink}
              href={`/wheel?date=${previousDate}`}
              aria-label={`Previous day: ${formatAssessmentDate(previousDate)}`}
            >
              <ChevronLeft size={17} aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link className={styles.todayLink} href="/wheel">
              Today
            </Link>
            <Link
              className={styles.dayLink}
              href={`/wheel?date=${nextDate}`}
              aria-label={`Next day: ${formatAssessmentDate(nextDate)}`}
            >
              <span>Next</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </nav>
          <form className={styles.dateForm} action="/wheel" method="get">
            <label htmlFor="assessment-date">Assessment date</label>
            <div className={styles.dateInputGroup}>
              <input
                id="assessment-date"
                name="date"
                type="date"
                defaultValue={date}
              />
              <button type="submit">Open</button>
            </div>
          </form>
        </div>
      </header>

      <div className={styles.workspace}>
        <WheelChart areas={areas} ratingsByArea={ratingsByArea} />

        <section className={styles.areasPanel} aria-labelledby="areas-heading">
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.sectionLabel}>
                {formatAssessmentDate(date)}
              </p>
              <h2 id="areas-heading">Your areas</h2>
            </div>
          </div>
          <p className={styles.formNote}>
            Rate each area from 1 to 10. Add only the areas you want to reflect
            on; an empty rating is not a zero.
          </p>
          <NewLifeAreaForm />
          {areas.length > 0 ? (
            <ul className={styles.areaList}>
              {areas.map((area) => (
                <LifeAreaCard
                  key={area.id}
                  area={area}
                  rating={ratingsByArea.get(area.id) ?? null}
                  assessmentDate={date}
                />
              ))}
            </ul>
          ) : (
            <p className={styles.emptyState}>
              Your wheel is empty for now. Add a life area above to start your
              own reflection.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
