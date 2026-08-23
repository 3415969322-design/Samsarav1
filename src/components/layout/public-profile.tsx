"use client";

import Link from "next/link";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { useLanguage } from "@/components/i18n/language-provider";
import { SamsaraActionScene } from "@/components/ui/samsara-action-scene";
import { SamsaraCircle } from "@/components/ui/samsara-circle";
import { SamsaraMemoryScene } from "@/components/ui/samsara-memory-scene";
import { SamsaraReturnScene } from "@/components/ui/samsara-return-scene";
import { SamsaraTraceScene } from "@/components/ui/samsara-trace-scene";

export function PublicProfile() {
  const { t } = useLanguage();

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

      <SamsaraReturnScene
        loginLabel={t("profile.enter")}
        registerLabel={t("register.submit")}
      />
    </main>
  );
}
