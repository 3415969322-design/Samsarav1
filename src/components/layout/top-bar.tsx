"use client";

import { LogOut, Moon, Search, Sun } from "lucide-react";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { logoutAction } from "@/features/auth/actions";
import type { SessionPayload } from "@/lib/auth/session";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/i18n/language-provider";
import { SamsaraAnchor } from "@/components/ui/samsara-anchor";

export function TopBar({ session }: { session: SessionPayload }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();

  return (
    <header className="samsara-topbar sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-panel/82 px-3 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <SamsaraAnchor className="lg:hidden" variant="mobile" />
        <button
          aria-keyshortcuts="Control+K Meta+K"
          className="samsara-command-trigger flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-background/60 px-3 text-left text-[0.9375rem] text-muted transition-colors duration-150 hover:border-accent/55 hover:bg-background/90 hover:text-foreground sm:max-w-lg"
          onClick={() => window.dispatchEvent(new Event("samsara:open-command-palette"))}
          type="button"
        >
          <Search className="h-4 w-4" />
          <span className="truncate">{t("topbar.search")}</span>
          <span className="ml-auto hidden rounded border border-line px-1.5 py-0.5 text-xs sm:inline">
            <span className="samsara-shortcut-default">⌘K</span>
            <span className="samsara-shortcut-windows">Ctrl K</span>
          </span>
        </button>
      </div>

      <div className="ml-2 flex items-center gap-1.5 sm:ml-3 sm:gap-2">
        <Button
          aria-label={t("theme.toggle")}
          className="h-11 w-11 px-0"
          onClick={toggleTheme}
          type="button"
          variant="secondary"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
        <LanguageToggle className="hidden h-11 px-3 sm:inline-flex" />
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium">{session.displayName}</p>
          <p className="text-[0.8125rem] text-muted">{session.email}</p>
        </div>
        <form action={logoutAction} className="hidden sm:block">
          <Button aria-label={t("topbar.logout")} className="h-11 w-11 px-0" type="submit">
            <LogOut className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}
