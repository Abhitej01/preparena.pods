/**
 * Seed the hosted Supabase project with the same demo dataset as the local
 * SQLite backend.
 *
 * Required environment variables:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY   (server-only; never expose to the browser)
 *
 * Usage:
 *   npm run seed:supabase
 *   npm run seed:supabase -- --reset
 *
 * The service role key bypasses RLS, which is required to create auth users and
 * insert their profiles. It must never be shipped to the client.
 */

import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";

import { DEMO_PASSWORD } from "@/lib/constants";
import { SEED_PODS, SEED_USERS } from "@/lib/db/seed-data";

loadEnvConfig(process.cwd());

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "\nMissing Supabase credentials.\n" +
      "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local,\n" +
      "then run `npm run seed:supabase` again.\n",
  );
  process.exit(1);
}

const reset = process.argv.includes("--reset");

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

type SupabaseUser = { id: string; email?: string | null };

async function findUserByEmail(email: string): Promise<SupabaseUser | null> {
  const target = email.toLowerCase();

  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;

    const found = data.users.find((user) => user.email?.toLowerCase() === target);
    if (found) return found;
    if (data.users.length < 200) return null;
  }

  return null;
}

async function ensureUser(user: (typeof SEED_USERS)[number]): Promise<string> {
  const existing = await findUserByEmail(user.email);
  if (existing) return existing.id;

  const { data, error } = await supabase.auth.admin.createUser({
    email: user.email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: {
      full_name: user.name,
      preferred_exam: user.exam,
      is_demo: true,
    },
  });

  if (error || !data.user) {
    // A concurrent run may have created the user between the lookup and insert.
    const retry = await findUserByEmail(user.email);
    if (retry) return retry.id;
    throw error ?? new Error(`Could not create demo user ${user.email}`);
  }

  return data.user.id;
}

async function main() {
  console.log(`\nSeeding Supabase project ${supabaseUrl}`);
  console.log(`  Mode: ${reset ? "reset demo pods then seed" : "seed if empty"}\n`);

  const userIds = new Map<string, string>();

  for (const user of SEED_USERS) {
    const id = await ensureUser(user);
    userIds.set(user.key, id);

    const { error } = await supabase.from("profiles").upsert(
      {
        id,
        full_name: user.name,
        avatar_url: null,
        preferred_exam: user.exam,
        is_demo: true,
      },
      { onConflict: "id" },
    );

    if (error) throw error;
    console.log(`  user  ${user.email}`);
  }

  if (reset) {
    const { error } = await supabase.from("pods").delete().eq("is_demo", true);
    if (error) throw error;
    console.log("\n  removed existing demo pods");
  } else {
    const { count, error } = await supabase
      .from("pods")
      .select("id", { count: "exact", head: true })
      .eq("is_demo", true);

    if (error) throw error;

    if ((count ?? 0) > 0) {
      console.log(
        `\n  ${count} demo pods already exist. Re-run with --reset to replace them.\n`,
      );
      return;
    }
  }

  const now = Date.now();
  const isoAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
  const dateIn = (days: number) => {
    const date = new Date(now + days * 86_400_000);
    return date.toISOString().slice(0, 10);
  };

  for (const pod of SEED_PODS) {
    const createdAt = isoAgo((pod.createdDaysAgo ?? 10) * 60 * 24);
    const ownerId = userIds.get(pod.owner);
    if (!ownerId) throw new Error(`Missing seeded user: ${pod.owner}`);

    const { data: insertedPod, error: podError } = await supabase
      .from("pods")
      .insert({
        name: pod.name,
        description: pod.description,
        exam: pod.exam,
        subject: pod.subject,
        preparation_level: pod.preparationLevel,
        created_by: ownerId,
        is_demo: true,
        created_at: createdAt,
        updated_at: createdAt,
      })
      .select("id")
      .single();

    if (podError || !insertedPod) throw podError ?? new Error(`Could not insert ${pod.name}`);
    const podId = insertedPod.id as string;

    const memberships = pod.members.map((memberKey, index) => {
      const userId = userIds.get(memberKey);
      if (!userId) throw new Error(`Missing seeded user: ${memberKey}`);
      return {
        pod_id: podId,
        user_id: userId,
        role: memberKey === pod.owner ? "owner" : "member",
        joined_at: isoAgo((pod.createdDaysAgo ?? 10) * 60 * 24 - index * 30),
      };
    });

    const { error: memberError } = await supabase.from("pod_members").insert(memberships);
    if (memberError) throw memberError;

    for (const goal of pod.goals) {
      const creatorId = userIds.get(goal.createdBy);
      if (!creatorId) throw new Error(`Missing seeded user: ${goal.createdBy}`);

      const { data: insertedGoal, error: goalError } = await supabase
        .from("goals")
        .insert({
          pod_id: podId,
          title: goal.title,
          description: goal.description,
          target_date: dateIn(goal.targetInDays),
          created_by: creatorId,
          created_at: isoAgo(60 * 24),
        })
        .select("id")
        .single();

      if (goalError || !insertedGoal) throw goalError ?? new Error(`Could not insert ${goal.title}`);

      if (goal.completedBy.length > 0) {
        const completions = goal.completedBy.map((memberKey) => {
          const userId = userIds.get(memberKey);
          if (!userId) throw new Error(`Missing seeded user: ${memberKey}`);
          return {
            goal_id: insertedGoal.id as string,
            user_id: userId,
            completed_at: isoAgo(60 * 8),
          };
        });

        const { error: completionError } = await supabase
          .from("goal_completions")
          .insert(completions);
        if (completionError) throw completionError;
      }
    }

    if (pod.messages.length > 0) {
      const messages = pod.messages.map((message) => {
        const senderId = userIds.get(message.user);
        if (!senderId) throw new Error(`Missing seeded user: ${message.user}`);
        return {
          pod_id: podId,
          sender_id: senderId,
          content: message.content,
          created_at: isoAgo(message.minutesAgo),
        };
      });

      const { error: messageError } = await supabase.from("messages").insert(messages);
      if (messageError) throw messageError;
    }

    console.log(`  pod   ${pod.name} (${pod.members.length}/7)`);
  }

  console.log(
    `\nDone. ${SEED_USERS.length} demo students and ${SEED_PODS.length} pods seeded.` +
      `\nDemo password: ${DEMO_PASSWORD}\n`,
  );
}

main().catch((error) => {
  console.error("\nSupabase seed failed:");
  console.error(error);
  process.exitCode = 1;
});
