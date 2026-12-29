import AuthForm from "@/components/auth/AuthForm";
import { sendPasswordReset } from "@/app/actions/auth";
import { redirectAuthenticatedUser } from "@/lib/auth/redirect-authenticated-user";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata = { title: "Reset your password" };

export default async function ForgotPasswordPage() {
  await redirectAuthenticatedUser();

  return (
    <AuthForm
      action={sendPasswordReset}
      mode="recovery"
      configured={Boolean(getSupabaseConfig())}
      title="Reset your password"
      description="We’ll send a reset link if an account is registered with that email."
    />
  );
}
