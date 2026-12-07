import { notFound } from "next/navigation";

import { ChatRoom, ChatSidebar } from "@/components/pods/chat-room";
import { requireUser } from "@/lib/db/auth/session";
import { listMessages } from "@/lib/services/messages";
import { getPodMembersUnchecked, getPodSummary } from "@/lib/services/pods";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseMessages, getSupabasePodMembers, getSupabasePodSummary } from "@/lib/supabase/data";

export const metadata = {
  title: "Pod chat",
};

export default async function PodChatPage({ params }: { params: Promise<{ podId: string }> }) {
  const user = await requireUser();
  const { podId } = await params;
  const pod = isSupabaseConfigured()
    ? await getSupabasePodSummary(podId, user.id)
    : getPodSummary(podId, user.id);
  if (!pod) notFound();
  if (!pod.is_member) return null;

  const messages = isSupabaseConfigured()
    ? await getSupabaseMessages(podId, user.id)
    : listMessages(podId, user.id);
  const members = isSupabaseConfigured()
    ? await getSupabasePodMembers(podId, user.id)
    : getPodMembersUnchecked(podId);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-start">
      <ChatRoom
        podId={pod.id}
        podName={pod.name}
        currentUser={user}
        members={members}
        initialMessages={messages}
      />
      <aside className="lg:sticky lg:top-8">
        <ChatSidebar members={members} currentUserId={user.id} />
      </aside>
    </div>
  );
}
