"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { isActiveNavItem, navItems } from "@/components/layout/nav-items";
import { useLanguage } from "@/components/i18n/language-provider";
import { SamsaraAnchor } from "@/components/ui/samsara-anchor";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <aside className="samsara-sidebar relative z-20 hidden w-72 shrink-0 border-r border-line bg-panel/88 backdrop-blur-xl lg:block">
      <Link className="samsara-sidebar-brand" href="/dashboard">
        <SamsaraAnchor variant="sidebar" />
        <div>
          <p>SAMSARA</p>
          <span>{t("nav.personalOs")}</span>
        </div>
      </Link>
      <nav className="max-h-[calc(100vh-4.5rem)] space-y-1 overflow-y-auto p-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActiveNavItem(pathname, item.href);

          return (
            <Link
              className={cn(
                "samsara-sidebar-link flex min-h-11 items-center rounded-lg px-3 py-2 text-[0.9375rem] text-muted transition-colors duration-150 hover:bg-background/70 hover:text-foreground",
                active && "is-active bg-background/85 text-foreground",
              )}
              href={item.href}
              key={item.href}
              onFocus={() => router.prefetch(item.href)}
              onPointerEnter={() => router.prefetch(item.href)}
              prefetch={false}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                {t(item.labelKey)}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
