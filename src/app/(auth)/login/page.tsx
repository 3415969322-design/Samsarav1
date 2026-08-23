import Link from "next/link";
import { redirect } from "next/navigation";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { T } from "@/components/i18n/text";
import { TranslatedInput } from "@/components/i18n/translated-controls";
import { loginAction } from "@/features/auth/actions";
import { getSessionFromCookies } from "@/lib/auth/server";
import { AuthShell } from "@/components/layout/auth-shell";
import { AuthSubmitButton } from "@/components/ui/auth-submit-button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string; next?: string }>;
}) {
  const session = await getSessionFromCookies();

  if (session) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const hasError = params?.error === "invalid";
  const hasDatabaseError = params?.error === "database";

  return (
    <AuthShell>
      <div className="mb-7 flex items-center justify-between gap-4">
        <p className="text-[0.8125rem] font-medium tracking-[0.08em] text-muted">
          THE CYCLE OF MEMORY
        </p>
        <LanguageToggle className="min-h-11 px-3" />
      </div>
      <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-[2.5rem]">
        <T k="login.title" />
      </h1>
      <p className="mt-3 text-base leading-7 text-muted">
        <T k="login.description" />
      </p>
      <form action={loginAction} className="samsara-motion-stagger mt-8 space-y-5">
        <input name="next" type="hidden" value={params?.next ?? "/dashboard"} />
        <div className="space-y-2">
          <label className="block text-[0.9375rem] font-medium" htmlFor="email">
            <T k="login.email" />
          </label>
          <TranslatedInput
            autoComplete="email"
            className="samsara-auth-input"
            id="email"
            name="email"
            placeholderKey="login.email"
            required
            type="email"
          />
        </div>
        <div className="space-y-2">
          <label className="block text-[0.9375rem] font-medium" htmlFor="password">
            <T k="login.password" />
          </label>
          <input
            autoComplete="current-password"
            className="samsara-auth-input"
            id="password"
            name="password"
            required
            type="password"
          />
        </div>
        {hasError ? (
          <p aria-live="polite" className="text-sm leading-6 text-danger" role="alert">
            <T k="login.invalid" />
          </p>
        ) : null}
        {hasDatabaseError ? (
          <p aria-live="polite" className="text-sm leading-6 text-danger" role="alert">
            <T k="login.databaseError" />
          </p>
        ) : null}
        <AuthSubmitButton labelKey="login.submit" pendingLabelKey="login.submitting" />
      </form>
      <Link
        className="mt-5 block min-h-11 text-center text-[0.9375rem] leading-[2.75rem] text-muted transition-colors duration-200 hover:text-foreground"
        href="/register"
      >
        <T k="login.registerLink" />
      </Link>
    </AuthShell>
  );
}
