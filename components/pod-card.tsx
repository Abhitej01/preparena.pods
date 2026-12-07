import Link from "next/link";
import { ArrowUpRight, BookOpen, Crown, Sparkles, Users } from "lucide-react";

import { AvatarStack } from "@/components/user-avatar";
import { CapacityBar } from "@/components/capacity-bar";
import { ExamBadge } from "@/components/exam-badge";
import { JoinPodButton } from "@/components/join-pod-button";
import { Badge } from "@/components/ui/badge";
import { POD_CAPACITY } from "@/lib/constants";
import type { PodSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

type PodCardProps = {
  pod: PodSummary;
  className?: string;
  compact?: boolean;
};

export function PodCard({ pod, className, compact = false }: PodCardProps) {
  const isFull = pod.member_count >= POD_CAPACITY;

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-2xl border border-border bg-white p-5 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-arena-200 hover:shadow-lift",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <ExamBadge exam={pod.exam} />
        <Badge variant="outline">{pod.preparation_level}</Badge>
        {pod.is_demo ? (
          <Badge variant="muted" className="gap-1">
            <Sparkles className="h-3 w-3" />
            Demo
          </Badge>
        ) : null}
        {pod.membership_role === "owner" ? (
          <Badge variant="accent" className="gap-1">
            <Crown className="h-3 w-3" />
            Owner
          </Badge>
        ) : null}
        <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <Users className="h-3.5 w-3.5" />
          {pod.member_count}/{POD_CAPACITY}
        </span>
      </div>

      <div className="mt-3 flex-1">
        <h3 className="text-[17px] font-bold leading-snug tracking-[-0.01em] text-ink">
          <Link href={`/pods/${pod.id}`} className="hover:text-arena-700">
            {pod.name}
            <span className="absolute inset-0 rounded-2xl" aria-hidden="true" />
          </Link>
        </h3>
        <p
          className={cn(
            "mt-1.5 text-sm leading-relaxed text-muted-foreground",
            compact ? "line-clamp-2" : "line-clamp-3",
          )}
        >
          {pod.description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-arena-600" />
            {pod.subject}
          </span>
          <span className="inline-flex items-center gap-1">
            by <span className="font-semibold text-ink-soft">{pod.owner_name}</span>
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
        <div className="min-w-0 flex-1">
          <AvatarStack users={pod.member_preview} max={4} size="xs" />
          <CapacityBar count={pod.member_count} showLabel={false} className="mt-2 max-w-[150px]" />
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-2">
          <Link
            href={`/pods/${pod.id}`}
            className="hidden items-center gap-1 text-xs font-semibold text-arena-700 hover:underline sm:inline-flex"
          >
            Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <JoinPodButton
            podId={pod.id}
            podName={pod.name}
            isMember={pod.is_member}
            isFull={isFull}
            size="sm"
          />
        </div>
      </div>
    </article>
  );
}
