"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/db/auth/session";
import { friendlyError } from "@/lib/errors";
import type { FormState } from "@/lib/form";
import { publishPodEvent } from "@/lib/realtime/bus";
import { createGoal, toggleGoalCompletion } from "@/lib/services/goals";
import type { ActionResult } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const goalSchema = z.object({
  podId: z.string().uuid(),
  title: z
    .string()
    .trim()
    .min(3, "Goal title must be at least 3 characters.")
    .max(120, "Goal title must be 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer.")
    .optional(),
  targetDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.")
    .optional()
    .or(z.literal("")),
});

function revalidatePod(podId: string) {
  revalidatePath(`/pods/${podId}`);
  revalidatePath(`/pods/${podId}/goals`);
  revalidatePath("/dashboard");
}

export async function createGoalAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in again." };

  const parsed = goalSchema.safeParse({
    podId: formData.get("podId"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    targetDate: formData.get("targetDate") ?? "",
  });

  if (!parsed.success) {
    return {
      fieldErrors: Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors).filter(
          (entry): entry is [string, string[]] => Boolean(entry[1]),
        ),
      ),
    };
  }

  try {
    let goalId: string;
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return { error: "Supabase is not configured correctly." };
      const { data, error } = await supabase.rpc("create_goal", {
        p_pod_id: parsed.data.podId,
        p_title: parsed.data.title,
        p_description: parsed.data.description || null,
        p_target_date: parsed.data.targetDate || null,
      });
      if (error) throw error;
      goalId = data as string;
    } else {
      goalId = createGoal(
        {
          podId: parsed.data.podId,
          title: parsed.data.title,
          description: parsed.data.description || null,
          targetDate: parsed.data.targetDate || null,
        },
        user.id,
      );
    }
    publishPodEvent(parsed.data.podId, {
      type: "goal.created",
      podId: parsed.data.podId,
      goalId,
    });
    revalidatePod(parsed.data.podId);
    return { success: "Goal created." };
  } catch (error) {
    return { error: friendlyError(error) };
  }
}

export async function toggleGoalAction(
  goalId: string,
  completed: boolean,
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  try {
    let result: { goalId: string; podId: string; completed: boolean };
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return { ok: false, error: "Supabase is not configured correctly." };
      const { data: goal, error: goalError } = await supabase
        .from("goals")
        .select("pod_id")
        .eq("id", goalId)
        .single();
      if (goalError) throw goalError;
      const { error } = await supabase.rpc("toggle_goal_completion", {
        p_goal_id: goalId,
        p_completed: completed,
      });
      if (error) throw error;
      result = { goalId, podId: goal.pod_id, completed };
    } else {
      result = toggleGoalCompletion(goalId, user.id, completed);
    }
    publishPodEvent(result.podId, {
      type: "goal.completion",
      podId: result.podId,
      goalId,
      userId: user.id,
    });
    revalidatePod(result.podId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}
