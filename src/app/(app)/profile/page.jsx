import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import ProfileForm from "./ProfileForm";
import DeleteAccountForm from "@/components/profile/DeleteAccountForm";
import styles from "./profile.module.css";

export const metadata = { title: "My profile" };

export default async function ProfilePage() {
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError && !isMissingAuthSession(userError)) {
    throw new Error("Your session could not be verified. Please sign in again.");
  }
  if (!userData.user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "display_name, year_theme, word_for_year, personal_declaration, currency_code",
    )
    .eq("id", userData.user.id)
    .single();

  if (error) {
    throw new Error(
      "Your profile could not be loaded. Check the database setup and try again.",
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.label}>Your settings</p>
        <h1>My profile</h1>
        <p>Keep the personal foundation of your workspace current.</p>
      </header>
      <ProfileForm profile={profile} />
      <DeleteAccountForm />
    </div>
  );
}
