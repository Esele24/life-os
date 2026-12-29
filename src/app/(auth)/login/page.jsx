import { signIn } from "@/app/actions/auth";
import AuthForm from "@/components/auth/AuthForm";
import { redirectAuthenticatedUser } from "@/lib/auth/redirect-authenticated-user";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }) {
  await redirectAuthenticatedUser();
  const params = await searchParams;

  return (
    <AuthForm
      action={signIn}
      mode="login"
      configured={Boolean(getSupabaseConfig())}
      title="Welcome back"
      description="Sign in to pick up where you left off."
      notice={
        params.error === "callback"
          ? "That confirmation or reset link could not be verified. Request a fresh link and try again."
          : undefined
      }
    />
  );
}
