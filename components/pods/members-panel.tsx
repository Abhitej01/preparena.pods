"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Crown,
  DoorOpen,
  Loader2,
  LogOut,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  deletePodAction,
  leavePodAction,
  transferOwnershipAction,
} from "@/lib/actions/pods";
import { POD_CAPACITY } from "@/lib/constants";
import type { PodMember } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type MembersPanelProps = {
  podId: string;
  podName: string;
  members: PodMember[];
  currentUserId: string;
  isOwner: boolean;
};

export function MembersPanel({
  podId,
  podName,
  members,
  currentUserId,
  isOwner,
}: MembersPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [transferTarget, setTransferTarget] = useState<PodMember | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const owner = members.find((member) => member.role === "owner");
  const otherMembers = members.filter((member) => member.id !== currentUserId);

  function handleTransfer() {
    if (!transferTarget) return;
    const target = transferTarget;
    startTransition(async () => {
      const result = await transferOwnershipAction(podId, target.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setTransferTarget(null);
      toast.success(`${target.full_name} is now the pod owner.`);
      router.refresh();
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deletePodAction(podId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setConfirmDelete(false);
      toast.success(`${podName} has been deleted.`);
      router.push("/pods");
    });
  }

  function handleLeave() {
    startTransition(async () => {
      let errorMessage: string | null = null;
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) {
          errorMessage = "Supabase is not configured correctly.";
        } else {
          const { error } = await supabase.rpc("leave_pod", { p_pod_id: podId });
          errorMessage = error?.message ?? null;
        }
      } else {
        const result = await leavePodAction(podId);
        if (!result.ok) errorMessage = result.error;
      }
      if (errorMessage) {
        toast.error(errorMessage);
        return;
      }
      setConfirmLeave(false);
      toast.success(`You left ${podName}.`);
      router.push("/pods");
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white px-5 py-3.5 shadow-soft">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Users className="h-4 w-4 text-arena-600" />
          {members.length} of {POD_CAPACITY} seats filled
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-arena-600" />
          Only pod members can see this list
        </div>
      </div>

      <div className="space-y-2.5">
        {members.map((member) => {
          const isCurrentUser = member.id === currentUserId;
          const isPodOwner = member.role === "owner";
          return (
            <div
              key={member.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-white p-4 shadow-card sm:flex-nowrap"
            >
              <UserAvatar
                name={member.full_name}
                src={member.avatar_url}
                size="md"
                className="shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-ink">
                    {member.full_name}
                    {isCurrentUser ? " (you)" : ""}
                  </p>
                  {isPodOwner ? (
                    <Badge variant="accent" className="gap-1">
                      <Crown className="h-3 w-3" />
                      Owner
                    </Badge>
                  ) : (
                    <Badge variant="outline">Member</Badge>
                  )}
                  {member.is_demo ? (
                    <Badge variant="muted" className="gap-1">
                      <Sparkles className="h-3 w-3" />
                      Demo
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {member.preferred_exam} aspirant · Joined {formatDate(member.joined_at)}
                </p>
              </div>

              {isOwner && !isPodOwner ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1.5"
                  onClick={() => setTransferTarget(member)}
                  disabled={isPending}
                >
                  <UserCog className="h-3.5 w-3.5" />
                  Make owner
                </Button>
              ) : null}
              {isCurrentUser && isPodOwner ? (
                <span className="shrink-0 rounded-full bg-ember-100 px-3 py-1 text-[11px] font-bold text-ember-800">
                  You own this pod
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      {isOwner ? (
        <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
          <h3 className="text-sm font-bold text-ink">Owner controls</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Ownership is single-owner by design. Transfer it before you leave, or delete the
            pod if the group has run its course.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1.5">
              <Crown className="h-3 w-3 text-ember-500" />
              {owner?.full_name ?? "You"} is the current owner
            </Badge>
            {otherMembers.length === 0 ? (
              <span className="text-[11px] text-muted-foreground">
                Invite another member before transferring ownership.
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-rose-600 shadow-soft">
            {isOwner ? <Trash2 className="h-4 w-4" /> : <DoorOpen className="h-4 w-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-ink">
              {isOwner ? "Delete this pod" : "Leave this pod"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {isOwner
                ? "Deleting the pod permanently removes its chat history, goals and memberships. This cannot be undone."
                : "You will lose access to the chat, shared goals and member list. You can rejoin later if there is room."}
            </p>
            <Button
              variant="destructive"
              size="sm"
              className="mt-3 gap-1.5"
              onClick={() => (isOwner ? setConfirmDelete(true) : setConfirmLeave(true))}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isOwner ? (
                <Trash2 className="h-3.5 w-3.5" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              {isOwner ? "Delete pod" : "Leave pod"}
            </Button>
            {isOwner ? (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Owners must transfer ownership before leaving.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <AlertDialog
        open={Boolean(transferTarget)}
        onOpenChange={(open) => {
          if (!open) setTransferTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Transfer ownership?</AlertDialogTitle>
            <AlertDialogDescription>
              {transferTarget?.full_name} will become the pod owner and gain control over
              goals, membership and deletion. You will become a regular member.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleTransfer();
              }}
              disabled={isPending}
            >
              {isPending ? "Transferring…" : "Transfer ownership"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {podName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the pod, its chat history, goals and all memberships.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleDelete();
              }}
              disabled={isPending}
            >
              {isPending ? "Deleting…" : "Delete pod"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmLeave} onOpenChange={setConfirmLeave}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave {podName}?</AlertDialogTitle>
            <AlertDialogDescription>
              You will lose access to this pod&apos;s chat, shared goals and member list. You
              can rejoin later if a seat is open.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleLeave();
              }}
              disabled={isPending}
            >
              {isPending ? "Leaving…" : "Leave pod"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
