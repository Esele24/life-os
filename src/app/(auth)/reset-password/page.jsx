import AuthForm from "@/components/auth/AuthForm";
import { updatePassword } from "@/app/actions/auth";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <AuthForm
      action={updatePassword}
      mode="password"
      configured={Boolean(getSupabaseConfig())}
      title="Choose a new password"
      description="Use at least eight characters. You can sign in with it after saving."
    />
  );
}
