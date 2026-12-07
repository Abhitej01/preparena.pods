import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Crown,
  Lock,
  Sparkles,
  Users,
} from "lucide-react";

import { CapacityBar } from "@/components/capacity-bar";
import { ExamBadge } from "@/components/exam-badge";
import { JoinPodButton } from "@/components/join-pod-button";
import { PodRealtimeRefresher } from "@/components/pods/pod-realtime-refresher";
import { PodTabs } from "@/components/pod-tabs";
import { AvatarStack } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/db/auth/session";
import { POD_CAPACITY } from "@/lib/constants";
import { getPodSummary } from "@/lib/services/pods";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabasePodSummary } from "@/lib/supabase/data";
import { formatDate } from "@/lib/utils";

export default async function PodLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ podId: string }>;
}) {
  const user = await requireUser();
  const { podId } = await params;
  const pod = isSupabaseConfigured()
    ? await getSupabasePodSummary(podId, user.id)
    : getPodSummary(podId, user.id);
  if (!pod) notFound();

  if (!pod.is_member) {
    const isFull = pod.member_count >= POD_CAPACITY;
    return (
      <div className="space-y-6">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to discover
        </Link>

        <section className="relative overflow-hidden rounded-[1.75rem] border border-border bg-white p-6 shadow-lift sm:p-8">
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-arena-50 to-transparent" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <ExamBadge exam={pod.exam} />
              <Badge variant="outline">{pod.preparation_level}</Badge>
              <Badge variant="muted" className="gap-1">
                <Lock className="h-3 w-3" />
                Members only
              </Badge>
              {pod.is_demo ? (
                <Badge variant="muted" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  Demo pod
                </Badge>
              ) : null}
            </div>

            <h1 className="mt-4 max-w-2xl font-display text-4xl leading-[1.04] tracking-[-0.02em] text-ink sm:text-5xl">
              {pod.name}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {pod.description}
            </p>

            <div className="mt-6 grid gap-4 rounded-2xl border border-border bg-sand-50/70 p-5 sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Subject
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                  <BookOpen className="h-4 w-4 text-arena-600" />
                  {pod.subject}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Owner
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                  <Crown className="h-4 w-4 text-ember-500" />
                  {pod.owner_name}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Created
                </p>
                <p className="mt-1 text-sm font-bold text-ink">{formatDate(pod.created_at)}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-border p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <AvatarStack users={pod.member_preview} max={4} size="sm" />
                <div>
                  <p className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Users className="h-4 w-4 text-arena-600" />
                    {pod.member_count} of {POD_CAPACITY} seats filled
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {isFull
                      ? "This pod is full. Join another pod or start your own."
                      : `${POD_CAPACITY - pod.member_count} seat${
                          POD_CAPACITY - pod.member_count === 1 ? "" : "s"
                        } still open.`}
                  </p>
                </div>
              </div>
              <div className="w-full sm:w-52">
                <CapacityBar count={pod.member_count} />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <JoinPodButton
                podId={pod.id}
                podName={pod.name}
                isMember={false}
                isFull={isFull}
                size="lg"
              />
              <Button asChild variant="outline" size="lg">
                <Link href="/discover">
                  Find another pod
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Lock className="h-3 w-3" />
              Chat, shared goals and the member list unlock when you join this pod.
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PodRealtimeRefresher podId={pod.id} />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/pods"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            My pods
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl leading-none tracking-[-0.02em] text-ink sm:text-4xl">
              {pod.name}
            </h1>
            <ExamBadge exam={pod.exam} />
            {pod.membership_role === "owner" ? (
              <Badge variant="accent" className="gap-1">
                <Crown className="h-3 w-3" />
                Owner
              </Badge>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {pod.subject} · {pod.preparation_level} · {pod.member_count}/{POD_CAPACITY} members
          </p>
        </div>
        <PodTabs podId={pod.id} />
      </div>

      {children}
    </div>
  );
}
