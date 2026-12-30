import { signUp } from "@/app/actions/auth";
import AuthForm from "@/components/auth/AuthForm";
import { redirectAuthenticatedUser } from "@/lib/auth/redirect-authenticated-user";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata = { title: "Create your account" };

export default async function RegisterPage() {
  await redirectAuthenticatedUser();

  return (
    <AuthForm
      action={signUp}
      mode="register"
      configured={Boolean(getSupabaseConfig())}
      title="Create your account"
      description="Create a private LIFE OS account, then add your own profile details when you’re ready."
    />
  );
}
