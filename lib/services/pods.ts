import { randomUUID } from "node:crypto";

import { POD_CAPACITY, type Exam, type PodRole, type PreparationLevel } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { assertPodMember, assertPodOwner, getMembership } from "@/lib/services/membership";
import { listGoalsForPod } from "@/lib/services/goals";
import { listRecentMessages } from "@/lib/services/messages";
import type { PodDetail, PodMember, PodSummary } from "@/lib/types";

type PodRow = {
  id: string;
  name: string;
  description: string;
  exam: Exam;
  subject: string;
  preparation_level: PreparationLevel;
  created_by: string;
  created_at: string;
  is_demo: number;
  member_count: number;
  goal_count: number;
  owner_name: string;
  owner_avatar_url: string | null;
  is_member: number;
  membership_role: PodRole | null;
};

const POD_SUMMARY_SELECT = `
  SELECT p.id, p.name, p.description, p.exam, p.subject, p.preparation_level,
         p.created_by, p.created_at, p.is_demo,
         (SELECT COUNT(*) FROM pod_members pmc WHERE pmc.pod_id = p.id) AS member_count,
         (SELECT COUNT(*) FROM goals g WHERE g.pod_id = p.id) AS goal_count,
         pr.full_name AS owner_name,
         pr.avatar_url AS owner_avatar_url,
         CASE WHEN me.id IS NULL THEN 0 ELSE 1 END AS is_member,
         me.role AS membership_role
  FROM pods p
  JOIN profiles pr ON pr.id = p.created_by
  LEFT JOIN pod_members me ON me.pod_id = p.id AND me.user_id = ?
`;

function mapPod(row: PodRow): PodSummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    exam: row.exam,
    subject: row.subject,
    preparation_level: row.preparation_level,
    created_by: row.created_by,
    created_at: row.created_at,
    is_demo: Boolean(row.is_demo),
    member_count: Number(row.member_count),
    goal_count: Number(row.goal_count),
    owner_name: row.owner_name,
    owner_avatar_url: row.owner_avatar_url,
    is_member: Boolean(row.is_member),
    membership_role: row.membership_role,
    member_preview: [],
  };
}

function attachMemberPreviews(pods: PodSummary[]): PodSummary[] {
  if (pods.length === 0) return pods;
  const db = getDb();
  const placeholders = pods.map(() => "?").join(", ");
  const rows = db
    .prepare(
      `SELECT pm.pod_id, pr.id, pr.full_name, pr.avatar_url
       FROM pod_members pm
       JOIN profiles pr ON pr.id = pm.user_id
       WHERE pm.pod_id IN (${placeholders})
       ORDER BY CASE pm.role WHEN 'owner' THEN 0 ELSE 1 END, pm.joined_at ASC`,
    )
    .all(...pods.map((pod) => pod.id)) as Array<{
    pod_id: string;
    id: string;
    full_name: string;
    avatar_url: string | null;
  }>;

  const byPod = new Map<string, PodSummary["member_preview"]>();
  for (const row of rows) {
    const list = byPod.get(row.pod_id) ?? [];
    if (list.length < 4) {
      list.push({ id: row.id, full_name: row.full_name, avatar_url: row.avatar_url });
    }
    byPod.set(row.pod_id, list);
  }

  return pods.map((pod) => ({ ...pod, member_preview: byPod.get(pod.id) ?? [] }));
}

export type ListPodsOptions = {
  viewerId: string;
  search?: string;
  exam?: Exam | "All";
  onlyMine?: boolean;
  excludeMine?: boolean;
  preferExam?: Exam;
  limit?: number;
};

export function listPodSummaries(options: ListPodsOptions): PodSummary[] {
  const conditions: string[] = [];
  const params: unknown[] = [options.viewerId];

  const search = options.search?.trim();
  if (search) {
    const like = `%${search}%`;
    conditions.push("(p.name LIKE ? OR p.description LIKE ? OR p.subject LIKE ?)");
    params.push(like, like, like);
  }

  if (options.exam && options.exam !== "All") {
    conditions.push("p.exam = ?");
    params.push(options.exam);
  }

  if (options.onlyMine) conditions.push("me.id IS NOT NULL");
  if (options.excludeMine) conditions.push("me.id IS NULL");

  let sql = POD_SUMMARY_SELECT;
  if (conditions.length > 0) sql += ` WHERE ${conditions.join(" AND ")}`;
  if (options.preferExam) {
    sql += " ORDER BY CASE WHEN p.exam = ? THEN 0 ELSE 1 END, p.created_at DESC";
    params.push(options.preferExam);
  } else {
    sql += " ORDER BY p.created_at DESC";
  }
  if (options.limit) {
    sql += " LIMIT ?";
    params.push(options.limit);
  }

  const rows = getDb().prepare(sql).all(...params) as PodRow[];
  return attachMemberPreviews(rows.map(mapPod));
}

export function getPodSummary(podId: string, viewerId: string): PodSummary | null {
  const row = getDb()
    .prepare(`${POD_SUMMARY_SELECT} WHERE p.id = ?`)
    .get(viewerId, podId) as PodRow | undefined;
  return row ? attachMemberPreviews([mapPod(row)])[0] : null;
}

export function getPodMembers(podId: string, viewerId: string): PodMember[] {
  assertPodMember(podId, viewerId);
  return getPodMembersUnchecked(podId);
}

export function getPodMembersUnchecked(podId: string): PodMember[] {
  const rows = getDb()
    .prepare(
      `SELECT pr.id, pr.full_name, pr.avatar_url, pr.preferred_exam, pr.is_demo, pr.created_at,
              pm.role, pm.joined_at
       FROM pod_members pm
       JOIN profiles pr ON pr.id = pm.user_id
       WHERE pm.pod_id = ?
       ORDER BY CASE pm.role WHEN 'owner' THEN 0 ELSE 1 END, pm.joined_at ASC`,
    )
    .all(podId) as Array<
    Omit<PodMember, "is_demo"> & { is_demo: number }
  >;

  return rows.map((row) => ({ ...row, is_demo: Boolean(row.is_demo) }));
}

export function getPodDashboard(podId: string, viewerId: string): PodDetail {
  const summary = getPodSummary(podId, viewerId);
  if (!summary) throw new AppError("POD_NOT_FOUND", "This pod could not be found.");
  assertPodMember(podId, viewerId);

  const { count } = getDb()
    .prepare("SELECT COUNT(*) AS count FROM messages WHERE pod_id = ?")
    .get(podId) as { count: number };

  return {
    ...summary,
    members: getPodMembersUnchecked(podId),
    goals: listGoalsForPod(podId, viewerId),
    recent_messages: listRecentMessages(podId, viewerId, 3),
    message_count: Number(count),
  };
}

export type CreatePodInput = {
  name: string;
  description: string;
  exam: Exam;
  subject: string;
  preparationLevel: PreparationLevel;
};

export function createPod(input: CreatePodInput, userId: string): string {
  const db = getDb();
  const podId = randomUUID();
  const now = new Date().toISOString();

  const create = db.transaction(() => {
    const profile = db.prepare("SELECT id FROM profiles WHERE id = ?").get(userId);
    if (!profile) throw new AppError("UNAUTHENTICATED", "Please sign in again.");

    db.prepare(
      `INSERT INTO pods (id, name, description, exam, subject, preparation_level, created_by, is_demo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    ).run(
      podId,
      input.name.trim(),
      input.description.trim(),
      input.exam,
      input.subject.trim(),
      input.preparationLevel,
      userId,
      now,
      now,
    );

    db.prepare(
      "INSERT INTO pod_members (id, pod_id, user_id, role, joined_at) VALUES (?, ?, ?, 'owner', ?)",
    ).run(randomUUID(), podId, userId, now);
  });

  create.immediate();
  return podId;
}

export function joinPod(podId: string, userId: string) {
  const db = getDb();
  const now = new Date().toISOString();

  const join = db.transaction(() => {
    const pod = db.prepare("SELECT id FROM pods WHERE id = ?").get(podId);
    if (!pod) throw new AppError("POD_NOT_FOUND", "This pod could not be found.");

    const existing = db
      .prepare("SELECT id FROM pod_members WHERE pod_id = ? AND user_id = ?")
      .get(podId, userId);
    if (existing) {
      throw new AppError("ALREADY_MEMBER", "You are already a member of this pod.");
    }

    const { count } = db
      .prepare("SELECT COUNT(*) AS count FROM pod_members WHERE pod_id = ?")
      .get(podId) as { count: number };
    if (count >= POD_CAPACITY) {
      throw new AppError(
        "POD_FULL",
        "This pod is full. Pods hold a maximum of 7 members, including the owner.",
      );
    }

    db.prepare(
      "INSERT INTO pod_members (id, pod_id, user_id, role, joined_at) VALUES (?, ?, ?, 'member', ?)",
    ).run(randomUUID(), podId, userId, now);
  });

  try {
    join.immediate();
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof Error && error.message.includes("POD_FULL")) {
      throw new AppError(
        "POD_FULL",
        "This pod is full. Pods hold a maximum of 7 members, including the owner.",
      );
    }
    if (error instanceof Error && error.message.includes("UNIQUE constraint")) {
      throw new AppError("ALREADY_MEMBER", "You are already a member of this pod.");
    }
    throw error;
  }

  return getPodSummary(podId, userId);
}

export function leavePod(podId: string, userId: string) {
  const membership = getMembership(podId, userId);
  if (!membership) throw new AppError("NOT_MEMBER", "You are not a member of this pod.");
  if (membership.role === "owner") {
    throw new AppError(
      "OWNER_CANNOT_LEAVE",
      "As the owner, transfer ownership or delete the pod before leaving.",
    );
  }

  getDb()
    .prepare("DELETE FROM pod_members WHERE pod_id = ? AND user_id = ?")
    .run(podId, userId);
}

export function transferOwnership(podId: string, ownerId: string, newOwnerId: string) {
  assertPodOwner(podId, ownerId);
  if (ownerId === newOwnerId) {
    throw new AppError("INVALID_OWNER", "Choose another member to become the owner.");
  }

  const target = getMembership(podId, newOwnerId);
  if (!target) throw new AppError("INVALID_OWNER", "That student is not a member of this pod.");

  const db = getDb();
  const now = new Date().toISOString();
  const transfer = db.transaction(() => {
    db.prepare("UPDATE pod_members SET role = 'member' WHERE pod_id = ? AND user_id = ?").run(
      podId,
      ownerId,
    );
    db.prepare("UPDATE pod_members SET role = 'owner' WHERE pod_id = ? AND user_id = ?").run(
      podId,
      newOwnerId,
    );
    db.prepare("UPDATE pods SET created_by = ?, updated_at = ? WHERE id = ?").run(
      newOwnerId,
      now,
      podId,
    );
  });
  transfer.immediate();
}

export function deletePod(podId: string, ownerId: string) {
  assertPodOwner(podId, ownerId);
  getDb().prepare("DELETE FROM pods WHERE id = ?").run(podId);
}
