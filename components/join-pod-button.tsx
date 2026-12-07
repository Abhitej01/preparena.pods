"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { joinPodAction } from "@/lib/actions/pods";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

type JoinPodButtonProps = {
  podId: string;
  podName: string;
  isMember: boolean;
  isFull: boolean;
  className?: string;
  size?: "default" | "sm" | "lg";
  label?: string;
};

export function JoinPodButton({
  podId,
  podName,
  isMember,
  isFull,
  className,
  size = "default",
  label,
}: JoinPodButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (isMember || !isFull) router.prefetch(`/pods/${podId}`);
  }, [isFull, isMember, podId, router]);

  if (isMember) {
    return (
      <Button
        size={size}
        className={cn("gap-1.5", className)}
        onClick={() => router.push(`/pods/${podId}`)}
      >
        {label ?? "Open pod"}
        <ArrowRight className="h-4 w-4" />
      </Button>
    );
  }

  if (isFull) {
    return (
      <Button variant="outline" size={size} disabled className={cn("gap-1.5", className)}>
        Pod full
      </Button>
    );
  }

  async function handleJoin() {
    setIsPending(true);
    let errorMessage: string | null = null;

    if (isSupabaseConfigured()) {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        errorMessage = "Supabase is not configured correctly.";
      } else {
        const { error } = await supabase.rpc("join_pod", { p_pod_id: podId });
        errorMessage = error?.message ?? null;
      }
    } else {
      const result = await joinPodAction(podId);
      if (!result.ok) errorMessage = result.error;
    }

    setIsPending(false);
    if (errorMessage) {
      toast.error(errorMessage);
      return;
    }

    toast.success(`Joined ${podName}`, {
      description: "Say hello in the pod chat and check the shared goals.",
    });
    router.push(`/pods/${podId}`);
  }

  return (
    <Button
      size={size}
      className={cn("gap-1.5", className)}
      onClick={handleJoin}
      disabled={isPending}
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
      {isPending ? "Joining…" : label ?? "Join pod"}
    </Button>
  );
}
