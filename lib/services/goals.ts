import { randomUUID } from "node:crypto";

import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { assertPodMember } from "@/lib/services/membership";
import type { Goal, GoalCompleter } from "@/lib/types";

type GoalRow = {
  id: string;
  pod_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  created_by: string;
  created_at: string;
  creator_name: string;
  completed_count: number;
  member_count: number;
  completed_by_viewer: number;
};

type CompleterRow = {
  goal_id: string;
  completed_at: string;
  id: string;
  full_name: string;
  avatar_url: string | null;
};

export function listGoalsForPod(podId: string, viewerId: string): Goal[] {
  assertPodMember(podId, viewerId);
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT g.id, g.pod_id, g.title, g.description, g.target_date, g.created_by, g.created_at,
              pr.full_name AS creator_name,
              (SELECT COUNT(*) FROM pod_members pm WHERE pm.pod_id = g.pod_id) AS member_count,
              (SELECT COUNT(*) FROM goal_completions gc WHERE gc.goal_id = g.id) AS completed_count,
              EXISTS(
                SELECT 1 FROM goal_completions gc2
                WHERE gc2.goal_id = g.id AND gc2.user_id = ?
              ) AS completed_by_viewer
       FROM goals g
       JOIN profiles pr ON pr.id = g.created_by
       WHERE g.pod_id = ?
       ORDER BY CASE WHEN g.target_date IS NULL THEN 1 ELSE 0 END,
                g.target_date ASC, g.created_at ASC`,
    )
    .all(viewerId, podId) as GoalRow[];

  if (rows.length === 0) return [];

  const placeholders = rows.map(() => "?").join(", ");
  const completerRows = db
    .prepare(
      `SELECT gc.goal_id, gc.completed_at, pr.id, pr.full_name, pr.avatar_url
       FROM goal_completions gc
       JOIN profiles pr ON pr.id = gc.user_id
       WHERE gc.goal_id IN (${placeholders})
       ORDER BY gc.completed_at ASC`,
    )
    .all(...rows.map((row) => row.id)) as CompleterRow[];

  const completersByGoal = new Map<string, GoalCompleter[]>();
  for (const row of completerRows) {
    const list = completersByGoal.get(row.goal_id) ?? [];
    list.push({
      id: row.id,
      full_name: row.full_name,
      avatar_url: row.avatar_url,
      completed_at: row.completed_at,
    });
    completersByGoal.set(row.goal_id, list);
  }

  return rows.map((row) => {
    const memberCount = Number(row.member_count);
    const completedCount = Number(row.completed_count);
    return {
      id: row.id,
      pod_id: row.pod_id,
      title: row.title,
      description: row.description,
      target_date: row.target_date,
      created_by: row.created_by,
      created_at: row.created_at,
      creator_name: row.creator_name,
      completed_count: completedCount,
      member_count: memberCount,
      completion_percent: memberCount > 0 ? (completedCount / memberCount) * 100 : 0,
      completed_by_viewer: Boolean(row.completed_by_viewer),
      completers: completersByGoal.get(row.id) ?? [],
    };
  });
}

export type CreateGoalInput = {
  podId: string;
  title: string;
  description: string | null;
  targetDate: string | null;
};

export function createGoal(input: CreateGoalInput, userId: string): string {
  assertPodMember(input.podId, userId);
  const goalId = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO goals (id, pod_id, title, description, target_date, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      goalId,
      input.podId,
      input.title.trim(),
      input.description?.trim() || null,
      input.targetDate || null,
      userId,
      new Date().toISOString(),
    );
  return goalId;
}

export function toggleGoalCompletion(
  goalId: string,
  userId: string,
  completed: boolean,
): { goalId: string; podId: string; completed: boolean } {
  const db = getDb();
  const goal = db
    .prepare("SELECT id, pod_id FROM goals WHERE id = ?")
    .get(goalId) as { id: string; pod_id: string } | undefined;
  if (!goal) throw new AppError("NOT_FOUND", "This goal could not be found.");

  assertPodMember(goal.pod_id, userId);

  if (completed) {
    db.prepare(
      `INSERT INTO goal_completions (id, goal_id, user_id, completed_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(goal_id, user_id) DO NOTHING`,
    ).run(randomUUID(), goalId, userId, new Date().toISOString());
  } else {
    db.prepare("DELETE FROM goal_completions WHERE goal_id = ? AND user_id = ?").run(
      goalId,
      userId,
    );
  }

  return { goalId, podId: goal.pod_id, completed };
}

export function summarizeGoals(goals: Goal[]) {
  const totalPossible = goals.reduce((sum, goal) => sum + goal.member_count, 0);
  const totalCompleted = goals.reduce((sum, goal) => sum + goal.completed_count, 0);
  return {
    goalCount: goals.length,
    totalCompleted,
    totalPossible,
    overallPercent: totalPossible > 0 ? (totalCompleted / totalPossible) * 100 : 0,
  };
}
