"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  LayoutDashboard,
  LogOut,
  Plus,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logoutAction } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";

const items: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/discover", label: "Discover pods", icon: Compass },
  { href: "/pods", label: "My pods", icon: Users },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/pods") {
    return pathname === "/pods" || pathname.startsWith("/pods/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppSidebar({ user }: { user: SessionUser }) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-border bg-sand-50/80 px-4 py-5 backdrop-blur lg:flex">
      <Link href="/dashboard" className="px-2" aria-label="PrepArena dashboard">
        <Logo size="sm" />
      </Link>

      <Button asChild className="mt-7 w-full justify-start gap-2">
        <Link href="/pods/new">
          <Plus className="h-4 w-4" />
          Create a pod
        </Link>
      </Button>

      <nav className="mt-7 space-y-1" aria-label="Main navigation">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                active
                  ? "bg-white text-ink shadow-soft"
                  : "text-ink-soft hover:bg-white/60 hover:text-ink",
              )}
            >
              <Icon
                className={cn(
                  "h-[18px] w-[18px]",
                  active ? "text-arena-700" : "text-muted-foreground",
                )}
              />
              {item.label}
              {active ? (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-ember-400" />
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-2xl border border-border/80 bg-white/70 p-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-arena-700">
            Study small
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            A pod is capped at 7 students. Enough to stay accountable, small enough to be heard.
          </p>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-2xl border border-border bg-white p-2.5 text-left shadow-soft transition-colors hover:border-arena-200">
              <UserAvatar
                name={user.full_name}
                src={user.avatar_url}
                size="md"
                className="shrink-0"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-ink">
                  {user.full_name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {user.preferred_exam} · {user.is_demo ? "Demo account" : "Student"}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-56">
            <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile">
                <UserRound className="h-4 w-4" />
                View profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <form action={logoutAction}>
              <DropdownMenuItem asChild>
                <button
                  type="submit"
                  className="w-full text-red-600 focus:bg-red-50 focus:text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}

export function MobileHeader({ user }: { user: SessionUser }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-sand-50/90 px-4 backdrop-blur lg:hidden">
      <Link href="/dashboard" aria-label="PrepArena dashboard">
        <Logo size="sm" />
      </Link>
      <div className="flex items-center gap-2">
        <Button asChild size="sm" variant="outline" className="hidden sm:inline-flex">
          <Link href="/pods/new">
            <Plus className="h-3.5 w-3.5" />
            New pod
          </Link>
        </Button>
        <Link href="/profile" aria-label="Your profile">
          <UserAvatar name={user.full_name} src={user.avatar_url} size="sm" />
        </Link>
      </div>
    </header>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto flex max-w-md items-stretch justify-between">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-semibold transition-colors",
                active ? "text-arena-700" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-10 items-center justify-center rounded-full transition-colors",
                  active && "bg-arena-50",
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              {item.label === "Discover pods" ? "Discover" : item.label === "My pods" ? "Pods" : item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
