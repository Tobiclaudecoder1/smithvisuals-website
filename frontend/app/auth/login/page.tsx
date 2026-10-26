import { LoginForm } from "@/components/core/login-form";
import { AuthBrand } from "@/components/site/auth-brand";
import { getAuthConfig } from "@/lib/auth/auth-store";

export default async function Page() {
  const authConfig = await getAuthConfig();

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <AuthBrand />
        <LoginForm hideSignUpLink={authConfig.registrationDisabled} />
      </div>
    </div>
  );
}
