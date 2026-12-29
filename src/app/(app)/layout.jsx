import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import AppShell from "@/components/shell/AppShell";
import { isMissingAuthSession } from "@/lib/supabase/auth-errors.mjs";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import styles from "./app-layout.module.css";

export default async function ProtectedLayout({ children }) {
  await connection();

  if (!getSupabaseConfig()) {
    return (
      <main className={styles.setup}>
        <p className={styles.brand}>
          LIFE <span>OS</span>
        </p>
        <h1>Connect your private workspace</h1>
        <p>
          Add your Supabase project URL and publishable key to{" "}
          <code>.env.local</code>, then restart the development server. The
          setup steps are in the project README.
        </p>
        <Link href="/login">Go to sign in</Link>
      </main>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && !isMissingAuthSession(error)) {
    throw new Error("Unable to verify your session. Please try again.");
  }
  if (!data.user) {
    redirect("/login");
  }

  return <AppShell email={data.user.email ?? ""}>{children}</AppShell>;
}
