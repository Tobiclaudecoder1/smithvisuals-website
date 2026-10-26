import { UpdatePasswordForm } from "@/components/core/update-password-form";
import { AuthBrand } from "@/components/site/auth-brand";
import Loading from "@/components/layout/loading";
import { Suspense } from "react";

export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <AuthBrand />
        <Suspense fallback={<Loading label="Lade…" animation="spinner" />}>
          {/* UpdatePasswordForm reads ?token= via useSearchParams. */}
          <UpdatePasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
