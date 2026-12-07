import { randomUUID } from "node:crypto";

import { hashPassword, verifyPassword } from "@/lib/db/auth/password";
import { EXAMS, type Exam } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { SessionUser } from "@/lib/types";

export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  preferredExam: Exam;
};

type AuthRow = {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  avatar_url: string | null;
  preferred_exam: Exam;
  is_demo: number;
  created_at: string;
};

function toSessionUser(row: Omit<AuthRow, "password_hash">): SessionUser {
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    preferred_exam: row.preferred_exam,
    is_demo: Boolean(row.is_demo),
    created_at: row.created_at,
  };
}

export function registerStudent(input: RegisterInput): SessionUser {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    throw new AppError("EMAIL_TAKEN", "An account with this email already exists.");
  }

  const id = randomUUID();
  const now = new Date().toISOString();
  const preferredExam = EXAMS.includes(input.preferredExam) ? input.preferredExam : "Other";

  const create = db.transaction(() => {
    db.prepare(
      "INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
    ).run(id, email, hashPassword(input.password), now);
    db.prepare(
      `INSERT INTO profiles (id, full_name, avatar_url, preferred_exam, is_demo, created_at, updated_at)
       VALUES (?, ?, NULL, ?, 0, ?, ?)`,
    ).run(id, input.fullName.trim(), preferredExam, now, now);
  });
  create();

  return {
    id,
    email,
    full_name: input.fullName.trim(),
    avatar_url: null,
    preferred_exam: preferredExam,
    is_demo: false,
    created_at: now,
  };
}

export function authenticate(emailInput: string, password: string): SessionUser {
  const db = getDb();
  const email = emailInput.trim().toLowerCase();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.password_hash, p.full_name, p.avatar_url, p.preferred_exam, p.is_demo, p.created_at
       FROM users u
       JOIN profiles p ON p.id = u.id
       WHERE u.email = ?`,
    )
    .get(email) as AuthRow | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new AppError("INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  return toSessionUser(row);
}

export function getUserById(userId: string): SessionUser | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.email, p.full_name, p.avatar_url, p.preferred_exam, p.is_demo, p.created_at
       FROM users u JOIN profiles p ON p.id = u.id WHERE u.id = ?`,
    )
    .get(userId) as Omit<AuthRow, "password_hash"> | undefined;
  return row ? toSessionUser(row) : null;
}

export function updateProfile(
  userId: string,
  input: { fullName: string; avatarUrl: string | null; preferredExam: Exam },
) {
  const db = getDb();
  const now = new Date().toISOString();
  const preferredExam = EXAMS.includes(input.preferredExam) ? input.preferredExam : "Other";
  db.prepare(
    `UPDATE profiles
     SET full_name = ?, avatar_url = ?, preferred_exam = ?, updated_at = ?
     WHERE id = ?`,
  ).run(input.fullName.trim(), input.avatarUrl?.trim() || null, preferredExam, now, userId);

  return getUserById(userId);
}
