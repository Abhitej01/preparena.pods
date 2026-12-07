import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";

import { hashPassword } from "@/lib/db/auth/password";
import { DEMO_PASSWORD } from "@/lib/constants";
import { SEED_PODS, SEED_USERS, SEED_USER_EMAILS } from "@/lib/db/seed-data";

type DB = Database.Database;

export { SEED_USER_EMAILS };

export function seedLocalDatabase(db: DB): boolean {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
    count: number;
  };
  if (existing.count > 0) return false;

  const now = Date.now();
  const isoAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
  const dateIn = (days: number) => {
    const date = new Date(now + days * 86_400_000);
    return date.toISOString().slice(0, 10);
  };

  const insertUser = db.prepare(
    "INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
  );
  const insertProfile = db.prepare(
    `INSERT INTO profiles (id, full_name, avatar_url, preferred_exam, is_demo, created_at, updated_at)
     VALUES (?, ?, ?, ?, 1, ?, ?)`,
  );
  const insertPod = db.prepare(
    `INSERT INTO pods (id, name, description, exam, subject, preparation_level, created_by, is_demo, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
  );
  const insertMember = db.prepare(
    "INSERT INTO pod_members (id, pod_id, user_id, role, joined_at) VALUES (?, ?, ?, ?, ?)",
  );
  const insertGoal = db.prepare(
    `INSERT INTO goals (id, pod_id, title, description, target_date, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertCompletion = db.prepare(
    "INSERT INTO goal_completions (id, goal_id, user_id, completed_at) VALUES (?, ?, ?, ?)",
  );
  const insertMessage = db.prepare(
    "INSERT INTO messages (id, pod_id, sender_id, content, created_at) VALUES (?, ?, ?, ?, ?)",
  );

  const seed = db.transaction(() => {
    const userIds = new Map<string, string>();

    for (const user of SEED_USERS) {
      const id = randomUUID();
      userIds.set(user.key, id);
      const createdAt = isoAgo(60 * 24 * 45);
      insertUser.run(id, user.email, hashPassword(DEMO_PASSWORD), createdAt);
      insertProfile.run(id, user.name, null, user.exam, createdAt, createdAt);
    }

    for (const pod of SEED_PODS) {
      const podId = randomUUID();
      const createdAt = isoAgo((pod.createdDaysAgo ?? 10) * 60 * 24);
      insertPod.run(
        podId,
        pod.name,
        pod.description,
        pod.exam,
        pod.subject,
        pod.preparationLevel,
        userIds.get(pod.owner),
        createdAt,
        createdAt,
      );

      pod.members.forEach((memberKey, index) => {
        insertMember.run(
          randomUUID(),
          podId,
          userIds.get(memberKey),
          memberKey === pod.owner ? "owner" : "member",
          isoAgo((pod.createdDaysAgo ?? 10) * 60 * 24 - index * 30),
        );
      });

      for (const goal of pod.goals) {
        const goalId = randomUUID();
        insertGoal.run(
          goalId,
          podId,
          goal.title,
          goal.description,
          dateIn(goal.targetInDays),
          userIds.get(goal.createdBy),
          isoAgo(60 * 24),
        );
        for (const completedBy of goal.completedBy) {
          insertCompletion.run(randomUUID(), goalId, userIds.get(completedBy), isoAgo(60 * 8));
        }
      }

      for (const message of pod.messages) {
        insertMessage.run(
          randomUUID(),
          podId,
          userIds.get(message.user),
          message.content,
          isoAgo(message.minutesAgo),
        );
      }
    }
  });

  seed();
  return true;
}
