"use client";

import { useFormStatus } from "react-dom";
import { T } from "@/components/i18n/text";
import type { TranslationKey } from "@/lib/i18n/dictionary";

export function AuthSubmitButton({
  labelKey,
  pendingLabelKey,
}: {
  labelKey: TranslationKey;
  pendingLabelKey: TranslationKey;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      aria-disabled={pending}
      className="samsara-auth-submit"
      disabled={pending}
      type="submit"
    >
      <span aria-hidden="true" className="samsara-auth-submit-indicator" />
      <T k={pending ? pendingLabelKey : labelKey} />
    </button>
  );
}
