import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { PodRole } from "@/lib/constants";

export type Membership = {
  id: string;
  pod_id: string;
  user_id: string;
  role: PodRole;
  joined_at: string;
};

export function getMembership(podId: string, userId: string): Membership | null {
  const row = getDb()
    .prepare(
      "SELECT id, pod_id, user_id, role, joined_at FROM pod_members WHERE pod_id = ? AND user_id = ?",
    )
    .get(podId, userId) as Membership | undefined;
  return row ?? null;
}

export function assertPodMember(podId: string, userId: string): Membership {
  const membership = getMembership(podId, userId);
  if (!membership) {
    throw new AppError("NOT_MEMBER", "You need to join this pod to view this.");
  }
  return membership;
}

export function assertPodOwner(podId: string, userId: string): Membership {
  const membership = assertPodMember(podId, userId);
  if (membership.role !== "owner") {
    throw new AppError("NOT_OWNER", "Only the pod owner can do that.");
  }
  return membership;
}
