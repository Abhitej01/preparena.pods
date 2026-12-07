"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  Target,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { createGoalAction, toggleGoalAction } from "@/lib/actions/goals";
import { initialFormState } from "@/lib/form";
import type { Goal, RealtimeEvent } from "@/lib/types";
import { formatPercent, formatRelative, formatTargetDate } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type GoalBoardProps = {
  podId: string;
  goals: Goal[];
  currentUserId: string;
};

export function GoalBoard({ podId, goals, currentUserId }: GoalBoardProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const source = new EventSource(`/api/realtime/pods/${podId}`);
    let timer: ReturnType<typeof setTimeout> | undefined;
    source.onerror = () => source.close();

    const refresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 250);
    };

    const handler = (event: MessageEvent<string>) => {
      try {
        const payload = JSON.parse(event.data) as RealtimeEvent;
        if (
          payload.type === "goal.created" ||
          payload.type === "goal.completion" ||
          payload.type === "member.joined" ||
          payload.type === "member.left" ||
          payload.type === "member.updated"
        ) {
          refresh();
        }
      } catch {
        // Ignore malformed real-time events.
      }
    };

    const types = [
      "goal.created",
      "goal.completion",
      "member.joined",
      "member.left",
      "member.updated",
    ];
    types.forEach((type) => source.addEventListener(type, handler as EventListener));

    return () => {
      if (timer) clearTimeout(timer);
      types.forEach((type) => source.removeEventListener(type, handler as EventListener));
      source.close();
    };
  }, [podId, router]);

  const totalPossible = goals.reduce((sum, goal) => sum + goal.member_count, 0);
  const totalCompleted = goals.reduce((sum, goal) => sum + goal.completed_count, 0);
  const overall = totalPossible > 0 ? (totalCompleted / totalPossible) * 100 : 0;
  const fullyComplete = goals.filter(
    (goal) => goal.member_count > 0 && goal.completed_count >= goal.member_count,
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="text-sand-200"
              />
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${(overall / 100) * 97.4} 97.4`}
                className="text-arena-600"
              />
            </svg>
            <span className="absolute text-[11px] font-extrabold text-ink">
              {Math.round(overall)}%
            </span>
          </div>
          <div>
            <p className="text-sm font-bold text-ink">Pod goal progress</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {goals.length === 0
                ? "No goals yet. Add one to give the pod a shared finish line."
                : `${totalCompleted} of ${totalPossible} member-goal completions · ${fullyComplete} goal${
                    fullyComplete === 1 ? "" : "s"
                  } fully complete`}
            </p>
          </div>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <GoalForm
              podId={podId}
              onDone={() => {
                setOpen(false);
                router.refresh();
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      {goals.length > 0 ? (
        <div className="space-y-3">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-white/60 px-6 py-14 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-arena-50 text-arena-700">
            <Target className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-ink">Set the first shared goal</h3>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Keep it specific and time-bound. Everyone marks their own completion, and the
            group sees the progress move.
          </p>
          <Button className="mt-5 gap-2" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Add a goal
          </Button>
        </div>
      )}
    </div>
  );
}

function GoalCard({
  goal,
  currentUserId,
}: {
  goal: Goal;
  currentUserId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState(goal.completed_by_viewer);

  useEffect(() => {
    setOptimistic(goal.completed_by_viewer);
  }, [goal.completed_by_viewer]);

  const completedCount = Math.max(
    0,
    goal.completed_count + (optimistic === goal.completed_by_viewer ? 0 : optimistic ? 1 : -1),
  );
  const percent = goal.member_count > 0 ? (completedCount / goal.member_count) * 100 : 0;

  function toggle() {
    const next = !optimistic;
    setOptimistic(next);
    startTransition(async () => {
      let errorMessage: string | null = null;
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) {
          errorMessage = "Supabase is not configured correctly.";
        } else {
          const { error } = await supabase.rpc("toggle_goal_completion", {
            p_goal_id: goal.id,
            p_completed: next,
          });
          errorMessage = error?.message ?? null;
        }
      } else {
        const result = await toggleGoalAction(goal.id, next);
        if (!result.ok) errorMessage = result.error;
      }
      if (errorMessage) {
        setOptimistic(!next);
        toast.error(errorMessage);
        return;
      }
      toast.success(next ? "Goal marked complete" : "Completion removed", {
        description: next
          ? "Your pod can see the progress move."
          : "The goal is open for you again.",
      });
    });
  }

  return (
    <article className="rounded-2xl border border-border bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-bold leading-snug text-ink">{goal.title}</h3>
            {completedCount >= goal.member_count && goal.member_count > 0 ? (
              <Badge variant="accent" className="gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Pod complete
              </Badge>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {goal.description ?? "No description added for this goal."}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" />
              Added by {goal.creator_name}
            </span>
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
            <span>{formatRelative(goal.created_at)}</span>
          </div>
        </div>

        <Button
          variant={optimistic ? "accent" : "outline"}
          size="sm"
          className="shrink-0 gap-1.5"
          onClick={toggle}
          disabled={isPending}
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : optimistic ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          {optimistic ? "Completed" : "Mark complete"}
        </Button>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Progress value={percent} className="h-2 flex-1" />
        <span className="w-20 text-right text-[11px] font-bold text-ink">
          {completedCount}/{goal.member_count}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
        <div className="flex items-center gap-2">
          {goal.completers.length > 0 ? (
            <>
              <div className="flex -space-x-1.5">
                {goal.completers.slice(0, 5).map((completer) => (
                  <UserAvatar
                    key={completer.id}
                    name={completer.full_name}
                    src={completer.avatar_url}
                    size="xs"
                    ring
                    className="ring-2 ring-white"
                  />
                ))}
              </div>
              <span className="text-[11px] text-muted-foreground">
                {goal.completers.length === 1
                  ? "1 member completed"
                  : `${goal.completers.length} members completed`}
              </span>
            </>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              No completions yet — be the first.
            </span>
          )}
        </div>
        <span className="text-[11px] font-semibold text-ink-soft">
          {formatPercent(percent)} of the pod
        </span>
      </div>

      {goal.completed_by_viewer ? (
        <p className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-arena-700">
          <CheckCircle2 className="h-3 w-3" />
          You marked this complete. The pod can see it.
        </p>
      ) : null}
      {goal.completers.some((completer) => completer.id === currentUserId) ? null : null}
    </article>
  );
}

function GoalForm({ podId, onDone }: { podId: string; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(createGoalAction, initialFormState);
  const handledSuccess = useRef(false);

  useEffect(() => {
    if (state.success && !handledSuccess.current) {
      handledSuccess.current = true;
      toast.success(state.success);
      onDone();
    }
  }, [state.success, onDone]);

  return (
    <form action={formAction}>
      <input type="hidden" name="podId" value={podId} />
      <DialogHeader>
        <DialogTitle>Add a shared goal</DialogTitle>
        <DialogDescription>
          Everyone in the pod can see this goal and mark their own completion.
        </DialogDescription>
      </DialogHeader>

      <div className="mt-5 space-y-4">
        {state.error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="goal-title">Goal title</Label>
          <Input
            id="goal-title"
            name="title"
            placeholder="e.g. Finish 30 rotational motion PYQs"
            maxLength={120}
            required
            autoFocus
            aria-invalid={Boolean(state.fieldErrors?.title)}
          />
          {state.fieldErrors?.title ? (
            <p className="text-xs text-red-600">{state.fieldErrors.title[0]}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="goal-description">Description (optional)</Label>
          <Textarea
            id="goal-description"
            name="description"
            placeholder="What counts as done? Any resources or constraints the pod should know?"
            rows={3}
            maxLength={500}
            aria-invalid={Boolean(state.fieldErrors?.description)}
          />
          {state.fieldErrors?.description ? (
            <p className="text-xs text-red-600">{state.fieldErrors.description[0]}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="goal-target">Target date (optional)</Label>
          <Input
            id="goal-target"
            name="targetDate"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            aria-invalid={Boolean(state.fieldErrors?.targetDate)}
          />
          {state.fieldErrors?.targetDate ? (
            <p className="text-xs text-red-600">{state.fieldErrors.targetDate[0]}</p>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              A target date keeps the goal honest. You can leave it open-ended.
            </p>
          )}
        </div>
      </div>

      <DialogFooter className="mt-6">
        <Button type="submit" className="gap-2" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {pending ? "Adding goal…" : "Add goal"}
        </Button>
      </DialogFooter>
    </form>
  );
}
