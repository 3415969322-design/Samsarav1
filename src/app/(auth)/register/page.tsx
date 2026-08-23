import Link from "next/link";
import { redirect } from "next/navigation";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { T } from "@/components/i18n/text";
import { TranslatedInput } from "@/components/i18n/translated-controls";
import { AuthShell } from "@/components/layout/auth-shell";
import { AuthSubmitButton } from "@/components/ui/auth-submit-button";
import { registerAction } from "@/features/auth/actions";
import { getSessionFromCookies } from "@/lib/auth/server";
import type { TranslationKey } from "@/lib/i18n/dictionary";

const errorMessages: Record<string, TranslationKey> = {
  "email-exists": "register.emailExists",
  "missing-fields": "register.missingFields",
  "password-mismatch": "register.passwordMismatch",
  "password-short": "register.passwordShort",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const session = await getSessionFromCookies();

  if (session) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const errorKey = params?.error ? errorMessages[params.error] : undefined;

  return (
    <AuthShell>
      <div className="mb-7 flex items-center justify-between gap-4">
        <p className="text-[0.8125rem] font-medium tracking-[0.08em] text-muted">
          THE CYCLE OF MEMORY
        </p>
        <LanguageToggle className="min-h-11 px-3" />
      </div>
      <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-[2.5rem]">
        <T k="register.title" />
      </h1>
      <p className="mt-3 text-base leading-7 text-muted">
        <T k="register.description" />
      </p>

      <form action={registerAction} className="samsara-motion-stagger mt-8 space-y-5">
        {([
          ["email", "register.email", "email", "email"],
          ["displayName", "register.displayName", "name", "text"],
          ["password", "register.password", "new-password", "password"],
          ["confirmPassword", "register.confirmPassword", "new-password", "password"],
        ] as const).map(([name, labelKey, autoComplete, type]) => (
          <div className="space-y-2" key={name}>
            <label className="block text-[0.9375rem] font-medium" htmlFor={name}>
              <T k={labelKey} />
            </label>
            <TranslatedInput
              autoComplete={autoComplete}
              className="samsara-auth-input"
              id={name}
              minLength={type === "password" ? 8 : undefined}
              name={name}
              placeholderKey={labelKey}
              required
              type={type}
            />
          </div>
        ))}

        {errorKey ? (
          <p aria-live="polite" className="text-sm leading-6 text-danger" role="alert">
            <T k={errorKey} />
          </p>
        ) : null}

        <AuthSubmitButton labelKey="register.submit" pendingLabelKey="register.submitting" />
      </form>

      <Link
        className="mt-5 block min-h-11 text-center text-[0.9375rem] leading-[2.75rem] text-muted transition-colors duration-200 hover:text-foreground"
        href="/login"
      >
        <T k="register.loginLink" />
      </Link>
    </AuthShell>
  );
}
