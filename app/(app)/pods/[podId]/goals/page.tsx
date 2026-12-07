import { notFound } from "next/navigation";

import { GoalBoard } from "@/components/pods/goal-board";
import { requireUser } from "@/lib/db/auth/session";
import { listGoalsForPod } from "@/lib/services/goals";
import { getPodSummary } from "@/lib/services/pods";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabasePodSummary, listSupabaseGoals } from "@/lib/supabase/data";

export const metadata = {
  title: "Shared goals",
};

export default async function PodGoalsPage({
  params,
}: {
  params: Promise<{ podId: string }>;
}) {
  const user = await requireUser();
  const { podId } = await params;
  const pod = isSupabaseConfigured()
    ? await getSupabasePodSummary(podId, user.id)
    : getPodSummary(podId, user.id);
  if (!pod) notFound();
  if (!pod.is_member) return null;

  const goals = isSupabaseConfigured()
    ? await listSupabaseGoals(podId, user.id)
    : listGoalsForPod(podId, user.id);

  return (
    <GoalBoard podId={podId} goals={goals} currentUserId={user.id} />
  );
}
