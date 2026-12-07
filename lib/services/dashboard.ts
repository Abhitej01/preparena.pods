import { getDb } from "@/lib/db";
import type { Exam } from "@/lib/constants";
import { listPodSummaries } from "@/lib/services/pods";
import type { DashboardData, SessionUser } from "@/lib/types";

type ActiveGoalRow = {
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
  pod_name: string;
  pod_exam: Exam;
};

export function getDashboardData(user: SessionUser): DashboardData {
  const db = getDb();
  const pods = listPodSummaries({ viewerId: user.id, onlyMine: true });
  const recommendations = listPodSummaries({
    viewerId: user.id,
    excludeMine: true,
    preferExam: user.preferred_exam,
    limit: 3,
  });

  const peers = db
    .prepare(
      `SELECT COUNT(DISTINCT pm.user_id) AS count
       FROM pod_members pm
       WHERE pm.pod_id IN (SELECT pod_id FROM pod_members WHERE user_id = ?)
         AND pm.user_id != ?`,
    )
    .get(user.id, user.id) as { count: number };

  const completed = db
    .prepare("SELECT COUNT(*) AS count FROM goal_completions WHERE user_id = ?")
    .get(user.id) as { count: number };

  const activeRows = db
    .prepare(
      `SELECT g.id, g.pod_id, g.title, g.description, g.target_date, g.created_by, g.created_at,
              pr.full_name AS creator_name,
              p.name AS pod_name, p.exam AS pod_exam,
              (SELECT COUNT(*) FROM pod_members pm WHERE pm.pod_id = g.pod_id) AS member_count,
              (SELECT COUNT(*) FROM goal_completions gc WHERE gc.goal_id = g.id) AS completed_count
       FROM goals g
       JOIN pods p ON p.id = g.pod_id
       JOIN profiles pr ON pr.id = g.created_by
       WHERE g.pod_id IN (SELECT pod_id FROM pod_members WHERE user_id = ?)
         AND NOT EXISTS (
           SELECT 1 FROM goal_completions gc2
           WHERE gc2.goal_id = g.id AND gc2.user_id = ?
         )
       ORDER BY CASE WHEN g.target_date IS NULL THEN 1 ELSE 0 END,
                g.target_date ASC, g.created_at ASC`,
    )
    .all(user.id, user.id) as ActiveGoalRow[];

  const activeGoals: DashboardData["active_goals"] = activeRows.map((row) => {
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
      completed_by_viewer: false,
      completers: [],
      pod_name: row.pod_name,
      pod_exam: row.pod_exam,
    };
  });

  return {
    user,
    pods,
    recommendations,
    stats: {
      pod_count: pods.length,
      peers: Number(peers.count),
      goals_completed: Number(completed.count),
      active_goals: activeGoals.length,
    },
    active_goals: activeGoals.slice(0, 4),
  };
}

export function getProfileStats(userId: string) {
  const db = getDb();
  const pods = db
    .prepare("SELECT COUNT(*) AS count FROM pod_members WHERE user_id = ?")
    .get(userId) as { count: number };
  const completed = db
    .prepare("SELECT COUNT(*) AS count FROM goal_completions WHERE user_id = ?")
    .get(userId) as { count: number };
  const messages = db
    .prepare("SELECT COUNT(*) AS count FROM messages WHERE sender_id = ?")
    .get(userId) as { count: number };
  return {
    pods: Number(pods.count),
    goalsCompleted: Number(completed.count),
    messages: Number(messages.count),
  };
}
