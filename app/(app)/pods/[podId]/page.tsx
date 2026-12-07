import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Crown,
  MessageCircle,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

import { AvatarStack, UserAvatar } from "@/components/user-avatar";
import { CapacityBar } from "@/components/capacity-bar";
import { EmptyState } from "@/components/empty-state";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/db/auth/session";
import { POD_CAPACITY } from "@/lib/constants";
import { getPodDashboard } from "@/lib/services/pods";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabasePodDashboard } from "@/lib/supabase/data";
import {
  formatDate,
  formatPercent,
  formatTargetDate,
  formatTime,
  pluralize,
} from "@/lib/utils";

export default async function PodOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ podId: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const user = await requireUser();
  const { podId } = await params;
  const { created } = await searchParams;
  const pod = isSupabaseConfigured()
    ? await getSupabasePodDashboard(podId, user.id)
    : getPodDashboard(podId, user.id);

  const nextGoal = pod.goals.find((goal) => !goal.completed_by_viewer) ?? pod.goals[0];
  const completedGoals = pod.goals.filter(
    (goal) => goal.member_count > 0 && goal.completed_count >= goal.member_count,
  ).length;
  const isOwner = pod.membership_role === "owner";

  return (
    <div className="space-y-6">
      {created ? (
        <div className="flex items-start gap-3 rounded-2xl border border-arena-200 bg-arena-50 px-4 py-3.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-arena-700" />
          <div>
            <p className="text-sm font-bold text-arena-900">Your pod is live.</p>
            <p className="mt-0.5 text-xs leading-relaxed text-arena-800/80">
              Add a shared goal and say hello in the chat. Six seats are open for study
              partners.
            </p>
          </div>
        </div>
      ) : null}

      <section className="relative overflow-hidden rounded-[1.75rem] bg-arena-900 p-6 text-white shadow-lift sm:p-8">
        <div className="absolute inset-0 dot-grid opacity-[0.14]" aria-hidden="true" />
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-arena-700/40 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border-white/10 bg-white/10 text-arena-100">
                {pod.exam} · {pod.subject}
              </Badge>
              <Badge className="border-white/10 bg-white/10 text-arena-100">
                {pod.preparation_level}
              </Badge>
              {isOwner ? (
                <Badge className="border-ember-300/30 bg-ember-300/15 text-ember-200">
                  <Crown className="h-3 w-3" />
                  You own this pod
                </Badge>
              ) : null}
            </div>
            <h2 className="mt-4 max-w-2xl font-display text-3xl leading-[1.05] tracking-[-0.02em] sm:text-4xl">
              {nextGoal ? (
                <>
                  Next shared goal:{" "}
                  <span className="italic text-ember-300">{nextGoal.title}</span>
                </>
              ) : (
                <>
                  Give this pod something to <span className="italic text-ember-300">aim at.</span>
                </>
              )}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-arena-100/80">
              {nextGoal
                ? nextGoal.description ??
                  `A shared goal for everyone in ${pod.name}. Mark your own completion when you're done.`
                : "Shared goals turn good intentions into a weekly rhythm. Add the first one and let the group move together."}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button asChild className="bg-ember-300 text-ink hover:bg-ember-400">
                <Link href={`/pods/${pod.id}/goals`}>
                  <Target className="h-4 w-4" />
                  {pod.goals.length > 0 ? "View goals" : "Add a goal"}
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="text-arena-100 hover:bg-white/10 hover:text-white"
              >
                <Link href={`/pods/${pod.id}/chat`}>
                  <MessageCircle className="h-4 w-4" />
                  Open chat
                </Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-arena-300">
                Pod capacity
              </p>
              <span className="text-xs font-bold text-white">
                {pod.member_count}/{POD_CAPACITY}
              </span>
            </div>
            <Progress
              value={(pod.member_count / POD_CAPACITY) * 100}
              className="mt-2 h-1.5 bg-white/10"
              indicatorClassName="bg-ember-300"
            />
            <div className="mt-4 flex items-center gap-3">
              <AvatarStack users={pod.member_preview} max={4} size="xs" />
              <p className="text-[11px] text-arena-100/70">
                {pod.member_count === POD_CAPACITY
                  ? "This pod is full."
                  : `${POD_CAPACITY - pod.member_count} seats open`}
              </p>
            </div>
            <div className="mt-4 border-t border-white/10 pt-3 text-[11px] text-arena-100/70">
              Created by <span className="font-semibold text-white">{pod.owner_name}</span>
              <br />
              {formatDate(pod.created_at)}
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Members"
          value={`${pod.member_count}/${POD_CAPACITY}`}
          hint={pod.member_count === POD_CAPACITY ? "Pod is full" : "Room to grow"}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Shared goals"
          value={pod.goals.length}
          hint={`${completedGoals} fully complete`}
          icon={<Target className="h-4 w-4" />}
          tone="amber"
        />
        <StatCard
          label="Chat messages"
          value={pod.message_count}
          hint="History is kept"
          icon={<MessageCircle className="h-4 w-4" />}
          tone="blue"
        />
        <StatCard
          label="Your completions"
          value={pod.goals.filter((goal) => goal.completed_by_viewer).length}
          hint="Goals you marked done"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="rose"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.12fr_0.88fr]">
        <section>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl tracking-[-0.01em] text-ink">Shared goals</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Progress is tracked per member, not as a leaderboard.
              </p>
            </div>
            <Link
              href={`/pods/${pod.id}/goals`}
              className="inline-flex items-center gap-1 text-xs font-bold text-arena-700 hover:underline"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {pod.goals.length > 0 ? (
              pod.goals.slice(0, 3).map((goal) => (
                <div key={goal.id} className="rounded-2xl border border-border bg-white p-4 shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-ink">{goal.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {goal.description ?? "No description added."}
                      </p>
                    </div>
                    {goal.completed_by_viewer ? (
                      <Badge variant="accent" className="shrink-0 gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        You completed
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0">
                        Open for you
                      </Badge>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <Progress value={goal.completion_percent} className="h-1.5 flex-1" />
                    <span className="w-24 text-right text-[11px] font-semibold text-muted-foreground">
                      {goal.completed_count}/{goal.member_count} members
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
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
                    <span className="font-semibold text-ink">
                      {formatPercent(goal.completion_percent)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                icon={<Target className="h-5 w-5" />}
                title="No shared goals yet"
                description="Add a specific goal so everyone knows what to work towards this week."
                action={
                  <Button asChild>
                    <Link href={`/pods/${pod.id}/goals`}>
                      <Target className="h-4 w-4" />
                      Add the first goal
                    </Link>
                  </Button>
                }
              />
            )}
          </div>
        </section>

        <div className="space-y-6">
          <section>
            <div className="flex items-end justify-between gap-3">
              <h2 className="font-display text-2xl tracking-[-0.01em] text-ink">Recent chat</h2>
              <Link
                href={`/pods/${pod.id}/chat`}
                className="text-xs font-bold text-arena-700 hover:underline"
              >
                Open chat →
              </Link>
            </div>

            <div className="mt-4 rounded-2xl border border-border bg-white p-4 shadow-card">
              {pod.recent_messages.length > 0 ? (
                <div className="space-y-3">
                  {pod.recent_messages.map((message) => {
                    const mine = message.sender_id === user.id;
                    return (
                      <div key={message.id} className="flex items-start gap-2.5">
                        <UserAvatar
                          name={message.sender.full_name}
                          src={message.sender.avatar_url}
                          size="sm"
                          className="shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="text-[11px] font-bold text-ink">
                              {mine ? "You" : message.sender.full_name.split(" ")[0]}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatTime(message.created_at)}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 rounded-2xl rounded-tl-md bg-sand-50 px-3 py-1.5 text-xs leading-relaxed text-ink-soft">
                            {message.content}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 text-center">
                  <MessageCircle className="mx-auto h-6 w-6 text-arena-500" />
                  <p className="mt-2 text-sm font-semibold text-ink">No messages yet.</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Break the ice and say what you are working on.
                  </p>
                  <Button asChild size="sm" className="mt-3">
                    <Link href={`/pods/${pod.id}/chat`}>Start the chat</Link>
                  </Button>
                </div>
              )}
            </div>
          </section>

          <section>
            <div className="flex items-end justify-between gap-3">
              <h2 className="font-display text-2xl tracking-[-0.01em] text-ink">Members</h2>
              <Link
                href={`/pods/${pod.id}/members`}
                className="text-xs font-bold text-arena-700 hover:underline"
              >
                View all →
              </Link>
            </div>
            <div className="mt-4 space-y-2 rounded-2xl border border-border bg-white p-3 shadow-card">
              {pod.members.slice(0, 5).map((member) => (
                <div key={member.id} className="flex items-center gap-2.5 rounded-xl px-1.5 py-1.5">
                  <UserAvatar
                    name={member.full_name}
                    src={member.avatar_url}
                    size="sm"
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-ink">
                      {member.full_name}
                      {member.id === user.id ? " (you)" : ""}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {member.role === "owner" ? "Pod owner" : `${member.preferred_exam} aspirant`}
                    </p>
                  </div>
                  {member.role === "owner" ? (
                    <Crown className="h-3.5 w-3.5 shrink-0 text-ember-500" />
                  ) : null}
                </div>
              ))}
              {pod.members.length > 5 ? (
                <p className="px-1.5 pt-1 text-[11px] text-muted-foreground">
                  +{pod.members.length - 5} more members
                </p>
              ) : null}
              <div className="mt-2 border-t border-border/70 pt-2.5">
                <CapacityBar count={pod.member_count} />
              </div>
            </div>
          </section>
        </div>
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        {pluralize(pod.members.length, "member")} · {pluralize(pod.goals.length, "shared goal")} ·{" "}
        {pluralize(pod.message_count, "message")}
      </p>
    </div>
  );
}
