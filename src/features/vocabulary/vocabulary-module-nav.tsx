import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Brain,
  FileUp,
  Library,
  Settings2,
  SpellCheck2,
} from "lucide-react";

const items = [
  { href: "/vocabulary", icon: Brain, label: "学习首页" },
  { href: "/vocabulary/import", icon: FileUp, label: "导入" },
  { href: "/vocabulary/library", icon: Library, label: "词库" },
  { href: "/vocabulary/review", icon: BookOpen, label: "复习" },
  { href: "/vocabulary/test", icon: SpellCheck2, label: "测试" },
  { href: "/vocabulary/stats", icon: BarChart3, label: "统计" },
  { href: "/vocabulary/settings", icon: Settings2, label: "设置" },
] as const;

export function VocabularyModuleNav() {
  return (
    <nav
      aria-label="单词记忆模块"
      className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-line bg-panel px-3 text-sm font-medium text-muted transition-colors duration-150 hover:bg-background hover:text-foreground active:opacity-80"
            href={item.href}
            key={item.href}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

