import { EventEmitter } from "node:events";

import type { RealtimeEvent } from "@/lib/types";

const globalForBus = globalThis as unknown as { __preparenaBus?: EventEmitter };

function getBus(): EventEmitter {
  if (!globalForBus.__preparenaBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(0);
    globalForBus.__preparenaBus = emitter;
  }
  return globalForBus.__preparenaBus;
}

function channel(podId: string) {
  return `pod:${podId}`;
}

export function publishPodEvent(podId: string, event: RealtimeEvent) {
  getBus().emit(channel(podId), event);
}

export function subscribeToPod(podId: string, listener: (event: RealtimeEvent) => void) {
  const bus = getBus();
  const name = channel(podId);
  bus.on(name, listener);
  return () => bus.off(name, listener);
}
