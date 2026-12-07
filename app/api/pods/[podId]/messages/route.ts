import { getSessionUser } from "@/lib/db/auth/session";
import { friendlyError, isAppError } from "@/lib/errors";
import { publishPodEvent } from "@/lib/realtime/bus";
import { listMessages, sendMessage } from "@/lib/services/messages";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ podId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });

  const { podId } = await params;
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return Response.json({ error: "Supabase is not configured." }, { status: 500 });
      const { data: membership } = await supabase.from("pod_members").select("id")
        .eq("pod_id", podId).eq("user_id", user.id).maybeSingle();
      if (!membership) return Response.json({ error: "You need to join this pod to view this." }, { status: 403 });
      const { data, error } = await supabase.from("messages")
        .select("id, pod_id, sender_id, content, created_at, sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)")
        .eq("pod_id", podId).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return Response.json({ messages: (data ?? []).reverse() });
    }
    const messages = listMessages(podId, user.id);
    return Response.json({ messages });
  } catch (error) {
    const status = isAppError(error) && error.code === "NOT_MEMBER" ? 403 : 400;
    return Response.json({ error: friendlyError(error) }, { status });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ podId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });

  const { podId } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const content =
    typeof body === "object" && body !== null && "content" in body
      ? String((body as { content: unknown }).content ?? "")
      : "";

  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return Response.json({ error: "Supabase is not configured." }, { status: 500 });
      const { data: membership } = await supabase.from("pod_members").select("id")
        .eq("pod_id", podId).eq("user_id", user.id).maybeSingle();
      if (!membership) return Response.json({ error: "You need to join this pod to send messages." }, { status: 403 });
      const trimmed = content.trim();
      if (!trimmed || trimmed.length > 2000) {
        return Response.json({ error: "Messages must be between 1 and 2,000 characters." }, { status: 400 });
      }
      const { data, error } = await supabase.from("messages")
        .insert({ pod_id: podId, sender_id: user.id, content: trimmed })
        .select("id, pod_id, sender_id, content, created_at, sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)")
        .single();
      if (error) throw error;
      return Response.json({ message: data }, { status: 201 });
    }
    const message = sendMessage(podId, user.id, content);
    publishPodEvent(podId, {
      type: "message.created",
      podId,
      message,
    });
    return Response.json({ message }, { status: 201 });
  } catch (error) {
    const status = isAppError(error) && error.code === "NOT_MEMBER" ? 403 : 400;
    return Response.json({ error: friendlyError(error) }, { status });
  }
}
