import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  LogOut,
  MessageCircle,
  Sparkles,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { ProfileForm } from "@/components/profile-form";
import { StatCard } from "@/components/stat-card";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/actions/auth";
import { requireUser } from "@/lib/db/auth/session";
import { getProfileStats } from "@/lib/services/dashboard";
import { formatDate } from "@/lib/utils";

export const metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const user = await requireUser();
  const stats = getProfileStats(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Profile"
        title="Your study identity."
        description="Keep your name and exam current so your pods know who they are studying with."
        actions={
          <form action={logoutAction}>
            <Button type="submit" variant="outline" className="gap-2">
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </form>
        }
      />

      <section className="relative overflow-hidden rounded-[1.75rem] border border-border bg-white p-6 shadow-card sm:p-8">
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-arena-50 to-transparent" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <UserAvatar name={user.full_name} src={user.avatar_url} size="xl" className="ring-4 ring-white" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-3xl leading-none tracking-[-0.02em] text-ink">
                {user.full_name}
              </h2>
              <Badge variant="accent">{user.preferred_exam}</Badge>
              {user.is_demo ? (
                <Badge variant="muted" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  Demo account
                </Badge>
              ) : null}
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">{user.email}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              Member since {formatDate(user.created_at)}
            </p>
          </div>
          <Button asChild variant="outline" className="shrink-0">
            <Link href="/pods">View my pods</Link>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3">
        <StatCard
          label="Pods"
          value={stats.pods}
          hint="Circles you belong to"
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Goals done"
          value={stats.goalsCompleted}
          hint="Your personal completions"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="amber"
        />
        <StatCard
          label="Messages"
          value={stats.messages}
          hint="Sent across your pods"
          icon={<MessageCircle className="h-4 w-4" />}
          tone="blue"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <ProfileForm user={user} />

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
            <h2 className="text-sm font-bold text-ink">How your profile is used</h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted-foreground">
              <li>Your name and initials appear in pod chat and member lists.</li>
              <li>Your preferred exam powers dashboard recommendations.</li>
              <li>Your email is never shown to other members.</li>
            </ul>
          </div>

          {user.is_demo ? (
            <div className="rounded-2xl bg-arena-900 p-5 text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-arena-300">
                Demo account
              </p>
              <p className="mt-2 font-display text-xl leading-tight">
                This is a seeded student account.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-arena-100/80">
                Use it to explore pods and real-time chat. Changes you make are saved to the
                local demo database.
              </p>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
