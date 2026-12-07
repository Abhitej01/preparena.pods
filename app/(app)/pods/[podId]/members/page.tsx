import { notFound } from "next/navigation";

import { MembersPanel } from "@/components/pods/members-panel";
import { requireUser } from "@/lib/db/auth/session";
import { getPodMembersUnchecked, getPodSummary } from "@/lib/services/pods";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabasePodMembers, getSupabasePodSummary } from "@/lib/supabase/data";

export const metadata = {
  title: "Pod members",
};

export default async function PodMembersPage({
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

  const members = isSupabaseConfigured()
    ? await getSupabasePodMembers(podId, user.id)
    : getPodMembersUnchecked(podId);

  return (
    <MembersPanel
      podId={pod.id}
      podName={pod.name}
      members={members}
      currentUserId={user.id}
      isOwner={pod.membership_role === "owner"}
    />
  );
}
