import { T } from "@/components/i18n/text";
import { SamsaraAnchor } from "@/components/ui/samsara-anchor";
import type { TranslationKey } from "@/lib/i18n/dictionary";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
  descriptionKey?: TranslationKey;
  eyebrow?: React.ReactNode;
  titleKey: TranslationKey;
};

export function PageHeader({
  actions,
  badge,
  className,
  descriptionKey,
  eyebrow,
  titleKey,
}: PageHeaderProps) {
  return (
    <section className={cn("samsara-page-header rounded-xl border border-line bg-panel/88 p-5 sm:p-6 lg:p-8", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <SamsaraAnchor className="mt-0.5 hidden shrink-0 sm:inline-flex" variant="page" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
            {eyebrow ? (
              <p className="text-[0.8125rem] font-semibold tracking-[0.08em] text-muted">
                {eyebrow}
              </p>
            ) : null}
            {badge}
            </div>
            <h1 className="mt-1 text-[2rem] font-semibold leading-tight tracking-[-0.025em] sm:text-[2.5rem] lg:text-[3rem]">
              <T k={titleKey} />
            </h1>
            {descriptionKey ? (
              <p className="mt-3 max-w-3xl text-base leading-7 text-muted">
                <T k={descriptionKey} />
              </p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
    </section>
  );
}
