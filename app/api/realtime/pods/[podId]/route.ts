import { getSessionUser } from "@/lib/db/auth/session";
import { getMembership } from "@/lib/services/membership";
import { subscribeToPod } from "@/lib/realtime/bus";
import type { RealtimeEvent } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ podId: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { podId } = await params;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: membership } = await supabase?.from("pod_members").select("id")
      .eq("pod_id", podId).eq("user_id", user.id).maybeSingle() ?? { data: null };
    if (!membership) return new Response("Forbidden", { status: 403 });
  } else {
    const membership = getMembership(podId, user.id);
    if (!membership) return new Response("Forbidden", { status: 403 });
  }

  const encoder = new TextEncoder();
  let closed = false;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let unsubscribe: (() => void) | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: RealtimeEvent) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`));
      };

      send({ type: "connected", at: new Date().toISOString() });
      unsubscribe = subscribeToPod(podId, send);
      heartbeat = setInterval(() => {
        if (!closed) controller.enqueue(encoder.encode(": keep-alive\n\n"));
      }, 20_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (heartbeat) clearInterval(heartbeat);
        unsubscribe?.();
        try {
          controller.close();
        } catch {
          // The stream may already be closed by the runtime.
        }
      };

      request.signal.addEventListener("abort", cleanup);
    },
    cancel() {
      closed = true;
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
