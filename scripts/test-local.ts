import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Use an isolated database so tests never touch the demo data.
const testDbPath = path.join(os.tmpdir(), `preparena-test-${Date.now()}.db`);
process.env.PREPARENA_DB_PATH = testDbPath;
process.env.PREPARENA_AUTO_SEED = "true";

import { hashPassword, verifyPassword } from "@/lib/db/auth/password";
import { DEMO_PASSWORD } from "@/lib/constants";
import { closeDb, getDb } from "@/lib/db";
import { seedLocalDatabase } from "@/lib/db/seed";
import { AppError } from "@/lib/errors";
import { authenticate, registerStudent, updateProfile } from "@/lib/services/auth";
import { createGoal, listGoalsForPod, toggleGoalCompletion } from "@/lib/services/goals";
import { listMessages, sendMessage } from "@/lib/services/messages";
import {
  createPod,
  deletePod,
  getPodDashboard,
  getPodMembersUnchecked,
  getPodSummary,
  joinPod,
  leavePod,
  listPodSummaries,
  transferOwnership,
} from "@/lib/services/pods";

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  \u2713 ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`  \u2717 ${name}`);
    console.error(`    ${error instanceof Error ? error.message : String(error)}`);
  }
}

function expectAppError(fn: () => unknown, code: string) {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof AppError, `Expected AppError, received ${String(error)}`);
    assert.equal(error.code, code);
    return;
  }
  assert.fail(`Expected AppError with code ${code}, but no error was thrown.`);
}

function run() {
  const db = getDb();

  console.log("\nPrepArena local integration tests\n");

  console.log("Seed and authentication");
  const ananya = authenticate("ananya@preparena.demo", DEMO_PASSWORD);
  const rohan = authenticate("rohan@preparena.demo", DEMO_PASSWORD);
  const aarav = authenticate("aarav@preparena.demo", DEMO_PASSWORD);
  const meera = authenticate("meera@preparena.demo", DEMO_PASSWORD);

  test("seeds 16 students and 10 pods", () => {
    const students = db.prepare("SELECT COUNT(*) AS count FROM profiles").get() as {
      count: number;
    };
    const pods = db.prepare("SELECT COUNT(*) AS count FROM pods").get() as { count: number };
    assert.equal(Number(students.count), 16);
    assert.equal(Number(pods.count), 10);
  });

  test("seeding is idempotent", () => {
    assert.equal(seedLocalDatabase(db), false);
  });

  test("demo accounts authenticate with the demo password", () => {
    assert.equal(ananya.email, "ananya@preparena.demo");
    assert.equal(rohan.email, "rohan@preparena.demo");
    assert.equal(aarav.email, "aarav@preparena.demo");
    assert.equal(meera.email, "meera@preparena.demo");
  });

  test("wrong password is rejected", () => {
    expectAppError(() => authenticate("ananya@preparena.demo", "wrong-password"), "INVALID_CREDENTIALS");
  });

  test("password hashing verifies correctly and never stores plaintext", () => {
    const hash = hashPassword("correct horse battery staple");
    assert.notEqual(hash, "correct horse battery staple");
    assert.equal(verifyPassword("correct horse battery staple", hash), true);
    assert.equal(verifyPassword("wrong", hash), false);
  });

  test("duplicate email registration is rejected", () => {
    expectAppError(
      () =>
        registerStudent({
          fullName: "Another Ananya",
          email: "ananya@preparena.demo",
          password: "password123",
          preferredExam: "JEE",
        }),
      "EMAIL_TAKEN",
    );
  });

  const newStudent = registerStudent({
    fullName: "Test Student",
    email: `test-${Date.now()}@preparena.demo`,
    password: "password123",
    preferredExam: "JEE",
  });

  test("a new student can register and update their profile", () => {
    assert.ok(newStudent.id);
    const updated = updateProfile(newStudent.id, {
      fullName: "Test Student Updated",
      avatarUrl: null,
      preferredExam: "NEET",
    });
    assert.equal(updated?.full_name, "Test Student Updated");
    assert.equal(updated?.preferred_exam, "NEET");
  });

  console.log("\nDiscovery and pod data");
  const allPods = listPodSummaries({ viewerId: ananya.id });
  const rotational = allPods.find((pod) => pod.name === "Rotational Motion Squad");
  const fullPod = allPods.find((pod) => pod.name === "JEE Main 2027 Sprint");
  assert.ok(rotational, "Rotational Motion Squad seed pod missing");
  assert.ok(fullPod, "JEE Main 2027 Sprint seed pod missing");

  test("seed pod capacities are realistic", () => {
    assert.equal(rotational.member_count, 5);
    assert.equal(fullPod.member_count, 7);
    assert.equal(rotational.is_member, true);
    assert.equal(rohan.is_demo, true);
  });

  test("search and exam filters work", () => {
    const physics = listPodSummaries({ viewerId: ananya.id, search: "rotational" });
    assert.equal(physics.length, 1);
    assert.equal(physics[0].name, "Rotational Motion Squad");

    const upsc = listPodSummaries({ viewerId: ananya.id, exam: "UPSC" });
    assert.ok(upsc.length >= 3);
    assert.ok(upsc.every((pod) => pod.exam === "UPSC"));
  });

  test("member-only discovery state is correct", () => {
    const summary = getPodSummary(rotational.id, rohan.id);
    assert.ok(summary);
    assert.equal(summary.is_member, false);
    assert.equal(summary.membership_role, null);
  });

  console.log("\nJoining and capacity");
  test("a student can join a pod with room", () => {
    const joined = joinPod(rotational.id, rohan.id);
    assert.ok(joined);
    assert.equal(joined.member_count, 6);
    assert.equal(joined.is_member, true);
    assert.equal(getPodMembersUnchecked(rotational.id).length, 6);
  });

  test("joining twice is rejected", () => {
    expectAppError(() => joinPod(rotational.id, rohan.id), "ALREADY_MEMBER");
  });

  test("the service rejects the eighth member", () => {
    expectAppError(() => joinPod(fullPod.id, meera.id), "POD_FULL");
  });

  test("the database trigger rejects the eighth member even on direct insert", () => {
    assert.throws(
      () =>
        db
          .prepare(
            "INSERT INTO pod_members (id, pod_id, user_id, role, joined_at) VALUES (?, ?, ?, 'member', ?)",
          )
          .run(randomUUID(), fullPod.id, newStudent.id, new Date().toISOString()),
      /POD_FULL/,
    );
  });

  test("the database trigger rejects owner spoofing on direct insert", () => {
    assert.throws(
      () =>
        db
          .prepare(
            "INSERT INTO pod_members (id, pod_id, user_id, role, joined_at) VALUES (?, ?, ?, 'owner', ?)",
          )
          .run(randomUUID(), rotational.id, newStudent.id, new Date().toISOString()),
      /INVALID_OWNER/,
    );
  });

  console.log("\nPrivate pod data");
  test("non-members cannot read chat history", () => {
    expectAppError(() => listMessages(rotational.id, meera.id), "NOT_MEMBER");
  });

  test("non-members cannot read the pod dashboard or goals", () => {
    expectAppError(() => getPodDashboard(rotational.id, meera.id), "NOT_MEMBER");
    expectAppError(() => listGoalsForPod(rotational.id, meera.id), "NOT_MEMBER");
  });

  test("senders cannot be impersonated", () => {
    expectAppError(() => sendMessage(rotational.id, meera.id, "I am not in this pod"), "NOT_MEMBER");
  });

  console.log("\nReal-time chat data");
  const message = sendMessage(rotational.id, ananya.id, "Integration test: hello from Ananya");
  test("a member can send a message with the correct sender", () => {
    assert.equal(message.sender_id, ananya.id);
    assert.equal(message.sender.full_name, "Ananya Sharma");
    assert.equal(message.content, "Integration test: hello from Ananya");
  });

  test("another member sees the new message in history", () => {
    const history = listMessages(rotational.id, rohan.id);
    assert.ok(history.some((item) => item.id === message.id));
  });

  test("empty and oversized messages are rejected", () => {
    expectAppError(() => sendMessage(rotational.id, ananya.id, "   "), "VALIDATION");
    expectAppError(() => sendMessage(rotational.id, ananya.id, "x".repeat(2001)), "VALIDATION");
  });

  console.log("\nShared goals");
  const goalId = createGoal(
    {
      podId: rotational.id,
      title: "Integration test goal",
      description: "Created by the automated test suite.",
      targetDate: null,
    },
    rohan.id,
  );

  test("a member can create a goal and another member can see it", () => {
    const goals = listGoalsForPod(rotational.id, ananya.id);
    const goal = goals.find((item) => item.id === goalId);
    assert.ok(goal);
    assert.equal(goal.member_count, 6);
    assert.equal(goal.completed_count, 0);
    assert.equal(goal.created_by, rohan.id);
  });

  test("goal completion is per member and idempotent", () => {
    toggleGoalCompletion(goalId, rohan.id, true);
    toggleGoalCompletion(goalId, rohan.id, true);
    let goal = listGoalsForPod(rotational.id, ananya.id).find((item) => item.id === goalId);
    assert.ok(goal);
    assert.equal(goal.completed_count, 1);
    assert.equal(goal.completed_by_viewer, false);
    assert.equal(goal.completers[0].id, rohan.id);

    goal = listGoalsForPod(rotational.id, rohan.id).find((item) => item.id === goalId);
    assert.ok(goal);
    assert.equal(goal.completed_by_viewer, true);

    toggleGoalCompletion(goalId, rohan.id, false);
    goal = listGoalsForPod(rotational.id, ananya.id).find((item) => item.id === goalId);
    assert.ok(goal);
    assert.equal(goal.completed_count, 0);
  });

  test("non-members cannot complete a goal", () => {
    expectAppError(() => toggleGoalCompletion(goalId, meera.id, true), "NOT_MEMBER");
  });

  console.log("\nOwnership rules");
  test("an owner cannot leave without transferring or deleting", () => {
    expectAppError(() => leavePod(rotational.id, aarav.id), "OWNER_CANNOT_LEAVE");
  });

  test("a non-owner cannot transfer ownership", () => {
    expectAppError(() => transferOwnership(rotational.id, rohan.id, aarav.id), "NOT_OWNER");
  });

  const transferPodId = createPod(
    {
      name: "Ownership Transfer Test",
      description: "A temporary pod created by the automated test suite.",
      exam: "JEE",
      subject: "Physics",
      preparationLevel: "Beginner",
    },
    ananya.id,
  );
  joinPod(transferPodId, rohan.id);

  test("a new pod starts with exactly one owner membership", () => {
    const members = getPodMembersUnchecked(transferPodId);
    assert.equal(members.length, 2);
    assert.equal(members.filter((member) => member.role === "owner").length, 1);
    assert.equal(members.find((member) => member.role === "owner")?.id, ananya.id);
  });

  test("ownership transfers atomically to another member", () => {
    transferOwnership(transferPodId, ananya.id, rohan.id);
    const members = getPodMembersUnchecked(transferPodId);
    assert.equal(members.filter((member) => member.role === "owner").length, 1);
    assert.equal(members.find((member) => member.role === "owner")?.id, rohan.id);
    assert.equal(members.find((member) => member.id === ananya.id)?.role, "member");
    assert.equal(getPodSummary(transferPodId, ananya.id)?.created_by, rohan.id);
  });

  test("the former owner can leave after transferring", () => {
    leavePod(transferPodId, ananya.id);
    assert.equal(getPodMembersUnchecked(transferPodId).length, 1);
  });

  test("the new owner still cannot leave", () => {
    expectAppError(() => leavePod(transferPodId, rohan.id), "OWNER_CANNOT_LEAVE");
  });

  test("a non-owner cannot delete the pod", () => {
    const podId = createPod(
      {
        name: "Delete Permission Test",
        description: "A temporary pod used to test delete permissions.",
        exam: "NEET",
        subject: "Biology",
        preparationLevel: "Intermediate",
      },
      ananya.id,
    );
    joinPod(podId, rohan.id);
    expectAppError(() => deletePod(podId, rohan.id), "NOT_OWNER");
    deletePod(podId, ananya.id);
  });

  test("deleting a pod cascades memberships, goals and messages", () => {
    const podId = createPod(
      {
        name: "Cascade Delete Test",
        description: "A temporary pod used to verify cascade deletes.",
        exam: "UPSC",
        subject: "Polity",
        preparationLevel: "Beginner",
      },
      ananya.id,
    );
    joinPod(podId, rohan.id);
    createGoal(
      { podId, title: "Temporary goal", description: null, targetDate: null },
      ananya.id,
    );
    sendMessage(podId, ananya.id, "This message should disappear with the pod.");
    deletePod(podId, ananya.id);

    const memberCount = db
      .prepare("SELECT COUNT(*) AS count FROM pod_members WHERE pod_id = ?")
      .get(podId) as { count: number };
    const goalCount = db
      .prepare("SELECT COUNT(*) AS count FROM goals WHERE pod_id = ?")
      .get(podId) as { count: number };
    const messageCount = db
      .prepare("SELECT COUNT(*) AS count FROM messages WHERE pod_id = ?")
      .get(podId) as { count: number };

    assert.equal(getPodSummary(podId, ananya.id), null);
    assert.equal(Number(memberCount.count), 0);
    assert.equal(Number(goalCount.count), 0);
    assert.equal(Number(messageCount.count), 0);
  });

  test("deleting the owned transfer pod works", () => {
    deletePod(transferPodId, rohan.id);
    assert.equal(getPodSummary(transferPodId, rohan.id), null);
  });

  console.log(`\n${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exitCode = 1;
}

try {
  run();
} finally {
  closeDb();
  for (const suffix of ["", "-wal", "-shm"]) {
    fs.rmSync(`${testDbPath}${suffix}`, { force: true });
  }
}
