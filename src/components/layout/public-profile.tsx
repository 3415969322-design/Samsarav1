"use client";

import Link from "next/link";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { useLanguage } from "@/components/i18n/language-provider";
import { Badge } from "@/components/ui/badge";
import { SamsaraActionScene } from "@/components/ui/samsara-action-scene";
import { SamsaraAiScene } from "@/components/ui/samsara-ai-scene";
import { SamsaraCircle } from "@/components/ui/samsara-circle";
import { SamsaraMemoryScene } from "@/components/ui/samsara-memory-scene";
import { SamsaraReturnScene } from "@/components/ui/samsara-return-scene";
import { SamsaraTraceScene } from "@/components/ui/samsara-trace-scene";

const stack = [
  "Next.js App Router",
  "React 19",
  "TypeScript",
  "Tailwind CSS",
  "Prisma 7",
  "PostgreSQL",
  "StorageProvider",
  "AIProvider",
];

export function PublicProfile() {
  const { t } = useLanguage();
  const features = [
    {
      title: t("profile.featureOsTitle"),
      text: t("profile.featureOsText"),
    },
    {
      title: t("profile.featureTodoTitle"),
      text: t("profile.featureTodoText"),
    },
    {
      title: t("profile.featureFilesTitle"),
      text: t("profile.featureFilesText"),
    },
    {
      title: t("profile.aiTitle"),
      text: t("profile.aiText"),
    },
  ];
  const principles = [
    t("profile.philosophy1"),
    t("profile.philosophy2"),
    t("profile.philosophy3"),
    t("profile.philosophy4"),
    t("profile.philosophy5"),
  ];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="samsara-public-hero">
        <div aria-hidden="true" className="samsara-public-hero-grain" />
        <div aria-hidden="true" className="samsara-public-hero-particles" />

        <nav aria-label="Public navigation" className="samsara-public-hero-nav">
          <Link className="samsara-public-hero-brand" href="/">
            <span>SAMSARA</span>
            <small>THE CYCLE OF MEMORY</small>
          </Link>
          <div className="samsara-public-hero-nav-actions">
            <LanguageToggle className="samsara-public-hero-language" />
            <Link className="samsara-public-hero-profile-link" href="/profile">
              {t("profile.profile")}
            </Link>
          </div>
        </nav>

        <div className="samsara-public-hero-stage">
          <SamsaraCircle />
          <div className="samsara-public-hero-copy">
            <p className="samsara-public-hero-kicker">THE CYCLE OF MEMORY</p>
            <h1>SAMSARA</h1>
            <p className="samsara-public-hero-subtitle">Your life, in one system.</p>
            <div className="samsara-public-hero-actions">
              <Link className="samsara-public-hero-primary" href="/login">
                {t("profile.enter")}
              </Link>
              <Link className="samsara-public-hero-secondary" href="/register">
                {t("register.submit")}
              </Link>
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="samsara-public-hero-index">
          <span>01</span>
          <i />
          <span>SAMSARA</span>
        </div>
      </section>

      <SamsaraTraceScene />

      <SamsaraMemoryScene />

      <SamsaraActionScene />

      <SamsaraAiScene />

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-muted">
            {t("profile.positioning")}
          </p>
          <h2 className="mt-3 text-3xl font-semibold">{t("profile.positioningTitle")}</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
            {t("profile.positioningText")}
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {features.map((feature) => (
            <article
              className="rounded-lg border border-line bg-panel p-5"
              key={feature.title}
            >
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-panel">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-muted">
              {t("profile.tech")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold">{t("profile.techTitle")}</h2>
            <div className="mt-5 flex flex-wrap gap-2">
              {stack.map((item) => (
                <Badge key={item}>{item}</Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-muted">
              {t("profile.development")}
            </p>
            <div className="mt-5 grid gap-3">
              {principles.map((principle) => (
                <div
                  className="rounded-md border border-line bg-background px-4 py-3 text-sm"
                  key={principle}
                >
                  {principle}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <SamsaraReturnScene
        loginLabel={t("profile.enter")}
        registerLabel={t("register.submit")}
      />
    </main>
  );
}
