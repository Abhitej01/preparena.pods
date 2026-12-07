/**
 * End-to-end real-time check against a running PrepArena server.
 *
 * It creates two authenticated HTTP sessions directly in the local database
 * (the same way the app stores them), opens the pod SSE stream as Student B,
 * sends a message as Student A, and waits for the live event to arrive.
 *
 * Usage:
 *   npm start          # in another terminal
 *   npx tsx scripts/test-realtime.ts
 */

import { createHash, randomBytes, randomUUID } from "node:crypto";

import Database from "better-sqlite3";

import { localDbPath } from "@/lib/db";

const baseUrl = process.env.PREPARENA_BASE_URL ?? "http://localhost:3000";
const db = new Database(localDbPath());
db.pragma("journal_mode = WAL");

type UserRow = { id: string; email: string };

function getUser(email: string): UserRow {
  const row = db.prepare("SELECT id, email FROM users WHERE email = ?").get(email) as
    | UserRow
    | undefined;
  if (!row) throw new Error(`Missing demo user ${email}. Run npm run db:seed first.`);
  return row;
}

function createSession(userId: string): string {
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  db.prepare(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(
    randomUUID(),
    userId,
    tokenHash,
    new Date(Date.now() + 3_600_000).toISOString(),
    new Date().toISOString(),
  );
  return token;
}

function cookieFor(token: string) {
  return `preparena_session=${token}`;
}

async function postMessage(podId: string, token: string, content: string) {
  const response = await fetch(`${baseUrl}/api/pods/${podId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieFor(token),
    },
    body: JSON.stringify({ content }),
  });
  const payload = (await response.json()) as { message?: { id: string }; error?: string };
  if (!response.ok || !payload.message) {
    throw new Error(`POST message failed (${response.status}): ${payload.error ?? "unknown"}`);
  }
  return payload.message.id;
}

function waitForSse(
  response: Response,
  predicate: (event: string, data: string) => boolean,
  timeoutMs = 10_000,
): Promise<{ event: string; data: string }> {
  if (!response.body) throw new Error("SSE response has no body.");

  return new Promise((resolve, reject) => {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      void reader.cancel();
      reject(new Error(`Timed out after ${timeoutMs}ms waiting for the SSE event.`));
    }, timeoutMs);

    const pump = async () => {
      try {
        while (!settled) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundary = buffer.indexOf("\n\n");
          while (boundary !== -1) {
            const raw = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);

            const event = raw
              .split("\n")
              .find((line) => line.startsWith("event: "))
              ?.slice(7);
            const data = raw
              .split("\n")
              .filter((line) => line.startsWith("data: "))
              .map((line) => line.slice(6))
              .join("\n");

            if (event && data && predicate(event, data)) {
              settled = true;
              clearTimeout(timer);
              await reader.cancel();
              resolve({ event, data });
              return;
            }
            boundary = buffer.indexOf("\n\n");
          }
        }
      } catch (error) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      }
    };

    void pump();
  });
}

async function main() {
  const ananya = getUser("ananya@preparena.demo");
  const rohan = getUser("rohan@preparena.demo");
  const meera = getUser("meera@preparena.demo");

  const pod = db
    .prepare("SELECT id FROM pods WHERE name = ?")
    .get("Rotational Motion Squad") as { id: string } | undefined;
  if (!pod) throw new Error("Missing Rotational Motion Squad seed pod.");

  const existingMembership = db
    .prepare("SELECT id FROM pod_members WHERE pod_id = ? AND user_id = ?")
    .get(pod.id, rohan.id);
  if (!existingMembership) {
    db.prepare(
      "INSERT INTO pod_members (id, pod_id, user_id, role, joined_at) VALUES (?, ?, ?, 'member', ?)",
    ).run(randomUUID(), pod.id, rohan.id, new Date().toISOString());
  }

  const ananyaToken = createSession(ananya.id);
  const rohanToken = createSession(rohan.id);
  const meeraToken = createSession(meera.id);

  try {
    const streamResponse = await fetch(`${baseUrl}/api/realtime/pods/${pod.id}`, {
      headers: { Cookie: cookieFor(rohanToken) },
    });

    if (!streamResponse.ok) {
      throw new Error(`SSE connection failed with status ${streamResponse.status}.`);
    }

    const fromAnanya = `Realtime test from Ananya ${Date.now()}`;
    const fromRohan = `Realtime reply from Rohan ${Date.now()}`;

    const ananyaMessageId = await postMessage(pod.id, ananyaToken, fromAnanya);

    const received = await waitForSse(
      streamResponse,
      (event, data) => event === "message.created" && data.includes(fromAnanya),
      10_000,
    );

    const rohanMessageId = await postMessage(pod.id, rohanToken, fromRohan);

    const denied = await fetch(`${baseUrl}/api/pods/${pod.id}/messages`, {
      headers: { Cookie: cookieFor(meeraToken) },
    });

    console.log("\nPrepArena real-time end-to-end check\n");
    console.log(`  Server:              ${baseUrl}`);
    console.log(`  Pod:                 Rotational Motion Squad (${pod.id})`);
    console.log(`  Student A message:   ${ananyaMessageId}`);
    console.log(`  Student B SSE event: ${received.event}`);
    console.log(`  Student B reply:     ${rohanMessageId}`);
    console.log(`  Non-member GET:      ${denied.status} (expected 403)`);
    console.log("\n  PASS: Student A's message reached Student B over SSE.\n");

    if (denied.status !== 403) process.exitCode = 1;
  } finally {
    db.prepare("DELETE FROM sessions WHERE token_hash IN (?, ?, ?)")
      .run(
        createHash("sha256").update(ananyaToken).digest("hex"),
        createHash("sha256").update(rohanToken).digest("hex"),
        createHash("sha256").update(meeraToken).digest("hex"),
      );
    db.close();
  }
}

main().catch((error) => {
  console.error("\nReal-time check failed:");
  console.error(error);
  process.exitCode = 1;
});
