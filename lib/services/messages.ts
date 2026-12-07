import { randomUUID } from "node:crypto";

import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { assertPodMember } from "@/lib/services/membership";
import type { Message } from "@/lib/types";

type MessageRow = {
  id: string;
  pod_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  full_name: string;
  avatar_url: string | null;
};

const MESSAGE_SELECT = `
  SELECT m.id, m.pod_id, m.sender_id, m.content, m.created_at,
         pr.full_name, pr.avatar_url
  FROM messages m
  JOIN profiles pr ON pr.id = m.sender_id
`;

function mapMessage(row: MessageRow): Message {
  return {
    id: row.id,
    pod_id: row.pod_id,
    sender_id: row.sender_id,
    content: row.content,
    created_at: row.created_at,
    sender: {
      id: row.sender_id,
      full_name: row.full_name,
      avatar_url: row.avatar_url,
    },
  };
}

export function listMessages(podId: string, viewerId: string, limit = 200): Message[] {
  assertPodMember(podId, viewerId);
  const rows = getDb()
    .prepare(
      `SELECT * FROM (
         ${MESSAGE_SELECT}
         WHERE m.pod_id = ?
         ORDER BY m.created_at DESC
         LIMIT ?
       ) ORDER BY created_at ASC`,
    )
    .all(podId, limit) as MessageRow[];
  return rows.map(mapMessage);
}

export function listRecentMessages(podId: string, viewerId: string, limit = 3): Message[] {
  assertPodMember(podId, viewerId);
  const rows = getDb()
    .prepare(
      `SELECT * FROM (
         ${MESSAGE_SELECT}
         WHERE m.pod_id = ?
         ORDER BY m.created_at DESC
         LIMIT ?
       ) ORDER BY created_at ASC`,
    )
    .all(podId, limit) as MessageRow[];
  return rows.map(mapMessage);
}

export function getMessage(messageId: string): Message | null {
  const row = getDb()
    .prepare(`${MESSAGE_SELECT} WHERE m.id = ?`)
    .get(messageId) as MessageRow | undefined;
  return row ? mapMessage(row) : null;
}

export function sendMessage(podId: string, senderId: string, contentInput: string): Message {
  assertPodMember(podId, senderId);
  const content = contentInput.trim();
  if (!content) throw new AppError("VALIDATION", "Write a message before sending.");
  if (content.length > 2000) {
    throw new AppError("VALIDATION", "Messages can be up to 2,000 characters.");
  }

  const messageId = randomUUID();
  getDb()
    .prepare(
      "INSERT INTO messages (id, pod_id, sender_id, content, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run(messageId, podId, senderId, content, new Date().toISOString());

  const message = getMessage(messageId);
  if (!message) throw new AppError("NOT_FOUND", "The message could not be created.");
  return message;
}
