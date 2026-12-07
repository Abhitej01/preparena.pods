"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import type { RealtimeEvent } from "@/lib/types";

/**
 * Keeps the pod header and member-sensitive server components fresh when
 * membership or ownership changes in another browser session.
 *
 * Chat and goal events are handled by their own components; this refresher is
 * deliberately scoped to membership and pod lifecycle events.
 */
export function PodRealtimeRefresher({ podId }: { podId: string }) {
  const router = useRouter();

  useEffect(() => {
    const source = new EventSource(`/api/realtime/pods/${podId}`);
    let timer: ReturnType<typeof setTimeout> | undefined;
    source.onerror = () => source.close();

    const refresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 200);
    };

    const handler = (event: MessageEvent<string>) => {
      try {
        const payload = JSON.parse(event.data) as RealtimeEvent;
        if (payload.type === "pod.deleted") {
          router.push("/pods");
          router.refresh();
          return;
        }
        if (
          payload.type === "member.joined" ||
          payload.type === "member.left" ||
          payload.type === "member.updated"
        ) {
          refresh();
        }
      } catch {
        // Ignore malformed events; the next event or navigation recovers.
      }
    };

    const types = ["member.joined", "member.left", "member.updated", "pod.deleted"];
    types.forEach((type) => source.addEventListener(type, handler as EventListener));

    return () => {
      if (timer) clearTimeout(timer);
      types.forEach((type) => source.removeEventListener(type, handler as EventListener));
      source.close();
    };
  }, [podId, router]);

  return null;
}
