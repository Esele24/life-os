import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Compass } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import styles from "./dashboard.module.css";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name, year_theme, word_for_year, personal_declaration")
    .eq("id", userData.user.id)
    .single();

  if (error) {
    throw new Error(
      "Your profile could not be loaded. Check the database setup and try again.",
    );
  }

  return (
    <div className={styles.dashboard}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.dateLabel}>Your personal workspace</p>
          <h1>
            {profile.display_name
              ? `Welcome, ${profile.display_name}.`
              : "Welcome to LIFE OS."}
          </h1>
        </div>
        <Link className={styles.profileLink} href="/profile">
          Edit profile <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </header>

      <section className={styles.yearPanel} aria-labelledby="year-theme">
        <div className={styles.yearHeading}>
          <span className={styles.yearMark} aria-hidden="true">
            <Compass size={21} strokeWidth={1.7} />
          </span>
          <div>
            <p className={styles.eyebrow}>2027 theme</p>
            <p className={styles.yearTheme}>{profile.year_theme}</p>
            <p className={styles.wordLabel}>Your word for the year</p>
            <h2 id="year-theme">{profile.word_for_year}</h2>
          </div>
        </div>
        <p className={styles.declaration}>{profile.personal_declaration}</p>
      </section>

      <section className={styles.foundationNote} aria-labelledby="foundation-title">
        <p className={styles.eyebrow}>A deliberate beginning</p>
        <h2 id="foundation-title">Start with what you want to become.</h2>
        <p>
          Your account and personal foundation are ready. Daily planning, goals,
          habits, and the other workspaces will be added and tested in their own
          development phases.
        </p>
      </section>
    </div>
  );
}
