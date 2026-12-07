"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MessageCircle, Target, Users } from "lucide-react";

import { cn } from "@/lib/utils";

const tabs = [
  { segment: "", label: "Overview", icon: Home },
  { segment: "/chat", label: "Chat", icon: MessageCircle },
  { segment: "/goals", label: "Goals", icon: Target },
  { segment: "/members", label: "Members", icon: Users },
] as const;

export function PodTabs({ podId }: { podId: string }) {
  const pathname = usePathname();
  const base = `/pods/${podId}`;

  return (
    <nav
      aria-label="Pod sections"
      className="flex items-center gap-1 overflow-x-auto rounded-full border border-border bg-white p-1 shadow-soft"
    >
      {tabs.map((tab) => {
        const href = `${base}${tab.segment}`;
        const active =
          tab.segment === "" ? pathname === base : pathname.startsWith(href);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.label}
            href={href}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm",
              active
                ? "bg-arena-900 text-white shadow-soft"
                : "text-ink-soft hover:bg-sand-100 hover:text-ink",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
