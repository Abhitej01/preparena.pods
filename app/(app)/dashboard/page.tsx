import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  MessageCircle,
  Plus,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { ExamBadge } from "@/components/exam-badge";
import { PageHeader } from "@/components/page-header";
import { PodCard } from "@/components/pod-card";
import { StatCard } from "@/components/stat-card";
import { AvatarStack } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/db/auth/session";
import { getDashboardData } from "@/lib/services/dashboard";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseDashboard } from "@/lib/supabase/data";
import { firstName, formatPercent, formatRelative, formatTargetDate } from "@/lib/utils";

export const metadata = {
  title: "Dashboard",
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const user = await requireUser();
  const data = isSupabaseConfigured()
    ? await getSupabaseDashboard(user)
    : getDashboardData(user);
  const nextGoal = data.active_goals[0];
  const myPods = data.pods.slice(0, 2);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your dashboard"
        title={`${greeting()}, ${firstName(user.full_name)}.`}
        description="Here is what your study circle is working on today."
        actions={
          <>
            <Button asChild variant="outline" className="hidden sm:inline-flex">
              <Link href="/discover">
                <Compass className="h-4 w-4" />
                Discover
              </Link>
            </Button>
            <Button asChild>
              <Link href="/pods/new">
                <Plus className="h-4 w-4" />
                Create pod
              </Link>
            </Button>
          </>
        }
      />

      <section className="relative overflow-hidden rounded-[1.75rem] bg-arena-900 p-6 text-white shadow-lift sm:p-8">
        <div className="absolute inset-0 dot-grid opacity-[0.14]" aria-hidden="true" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-arena-700/40 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div>
            <Badge className="border-white/10 bg-white/10 text-arena-100">
              <Sparkles className="h-3 w-3" />
              Your study circle
            </Badge>
            <h2 className="mt-3 max-w-xl font-display text-3xl leading-[1.04] tracking-[-0.02em] sm:text-4xl">
              {nextGoal ? (
                <>
                  Next up: <span className="italic text-ember-300">{nextGoal.title}</span>
                </>
              ) : (
                <>
                  A quiet day is a good day to <span className="italic text-ember-300">set a goal.</span>
                </>
              )}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-arena-100/80">
              {nextGoal
                ? `${nextGoal.pod_name} is working towards this together. ${nextGoal.completed_count} of ${nextGoal.member_count} members have marked it complete.`
                : "Open a pod, add a shared goal and give your study circle something specific to move towards."}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {nextGoal ? (
                <Button
                  asChild
                  className="bg-ember-300 text-ink hover:bg-ember-400"
                  size="sm"
                >
                  <Link href={`/pods/${nextGoal.pod_id}/goals`}>
                    View shared goals
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              ) : (
                <Button asChild className="bg-ember-300 text-ink hover:bg-ember-400" size="sm">
                  <Link href="/discover">
                    Find a pod
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-arena-100 hover:bg-white/10 hover:text-white"
              >
                <Link href="/pods">Open my pods</Link>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-arena-300">
                Pods joined
              </p>
              <p className="mt-1.5 font-display text-3xl leading-none">{data.stats.pod_count}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-arena-300">
                Study peers
              </p>
              <p className="mt-1.5 font-display text-3xl leading-none">{data.stats.peers}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-arena-300">
                Goals completed
              </p>
              <p className="mt-1.5 font-display text-3xl leading-none">
                {data.stats.goals_completed}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-arena-300">
                Active goals
              </p>
              <p className="mt-1.5 font-display text-3xl leading-none">
                {data.stats.active_goals}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Pods joined"
          value={data.stats.pod_count}
          hint="Small circles, real accountability"
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Study peers"
          value={data.stats.peers}
          hint="People in your pods"
          icon={<MessageCircle className="h-4 w-4" />}
          tone="blue"
        />
        <StatCard
          label="Goals completed"
          value={data.stats.goals_completed}
          hint="Your personal completions"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="amber"
        />
        <StatCard
          label="Active goals"
          value={data.stats.active_goals}
          hint="Still open in your pods"
          icon={<Target className="h-4 w-4" />}
          tone="rose"
        />
      </section>

      <section>
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl tracking-[-0.01em] text-ink">My pods</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The study circles you are part of.
            </p>
          </div>
          <Link
            href="/pods"
            className="inline-flex items-center gap-1 text-xs font-bold text-arena-700 hover:underline"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {myPods.length > 0 ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {myPods.map((pod) => (
              <PodCard key={pod.id} pod={pod} compact />
            ))}
          </div>
        ) : (
          <EmptyState
            className="mt-4"
            icon={<Users className="h-5 w-5" />}
            title="You haven't joined a pod yet"
            description="Discover a study circle that matches your exam, or create your own and invite your study partners."
            action={
              <Button asChild>
                <Link href="/discover">
                  <Compass className="h-4 w-4" />
                  Discover pods
                </Link>
              </Button>
            }
          />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl tracking-[-0.01em] text-ink">
                Goals to move forward
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Shared goals you haven&apos;t marked complete yet.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {data.active_goals.length > 0 ? (
              data.active_goals.map((goal) => (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-border bg-white p-4 shadow-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ExamBadge exam={goal.pod_exam} />
                        <span className="truncate text-[11px] font-semibold text-muted-foreground">
                          {goal.pod_name}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-ink">{goal.title}</h3>
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {goal.completed_count}/{goal.member_count}
                    </Badge>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <Progress value={goal.completion_percent} className="h-1.5 flex-1" />
                    <span className="w-11 text-right text-[11px] font-bold text-ink">
                      {formatPercent(goal.completion_percent)}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      {goal.target_date ? (
                        <>
                          <CalendarDays className="h-3 w-3" />
                          Target {formatTargetDate(goal.target_date)}
                        </>
                      ) : (
                        <>
                          <Target className="h-3 w-3" />
                          No target date
                        </>
                      )}
                    </span>
                    <Link
                      href={`/pods/${goal.pod_id}/goals`}
                      className="text-[11px] font-bold text-arena-700 hover:underline"
                    >
                      Open goal →
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-white/60 px-5 py-8 text-center">
                <CheckCircle2 className="mx-auto h-6 w-6 text-arena-500" />
                <p className="mt-2 text-sm font-semibold text-ink">Everything is complete.</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add a new shared goal when your pod is ready for the next milestone.
                </p>
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl tracking-[-0.01em] text-ink">
                Recommended for {user.preferred_exam}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pods with room for one more.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {data.recommendations.length > 0 ? (
              data.recommendations.map((pod) => (
                <Link
                  key={pod.id}
                  href={`/pods/${pod.id}`}
                  className="group flex items-center gap-3 rounded-2xl border border-border bg-white p-3.5 shadow-card transition-all hover:-translate-y-0.5 hover:border-arena-200 hover:shadow-lift"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-arena-50 font-display text-lg text-arena-800">
                    {pod.name.slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink group-hover:text-arena-700">
                      {pod.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {pod.exam} · {pod.subject} · {pod.member_count}/7 members
                    </p>
                    <div className="mt-1.5">
                      <AvatarStack users={pod.member_preview} max={3} size="xs" />
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-arena-700" />
                </Link>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-border bg-white/60 px-5 py-8 text-center text-sm text-muted-foreground">
                You&apos;re in every matching pod. Create a new one?
              </p>
            )}
            <Button asChild variant="outline" className="w-full">
              <Link href="/discover">
                Browse all pods
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </div>

      {nextGoal ? (
        <p className="text-center text-[11px] text-muted-foreground">
          Last activity {formatRelative(nextGoal.created_at)} · Keep showing up.
        </p>
      ) : null}
    </div>
  );
}
