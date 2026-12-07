"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getSessionUser } from "@/lib/db/auth/session";
import { EXAMS, PREPARATION_LEVELS } from "@/lib/constants";
import { friendlyError } from "@/lib/errors";
import type { FormState } from "@/lib/form";
import { publishPodEvent } from "@/lib/realtime/bus";
import {
  createPod,
  deletePod,
  joinPod,
  leavePod,
  transferOwnership,
} from "@/lib/services/pods";
import type { ActionResult } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const createPodSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Pod name must be at least 3 characters.")
    .max(60, "Pod name must be 60 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(10, "Add a short description of at least 10 characters.")
    .max(600, "Description must be 600 characters or fewer."),
  exam: z.enum(EXAMS),
  subject: z
    .string()
    .trim()
    .min(2, "Subject must be at least 2 characters.")
    .max(40, "Subject must be 40 characters or fewer."),
  preparationLevel: z.enum(PREPARATION_LEVELS),
});

function revalidatePodPaths(podId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/discover");
  revalidatePath("/pods");
  if (podId) {
    revalidatePath(`/pods/${podId}`);
    revalidatePath(`/pods/${podId}/goals`);
    revalidatePath(`/pods/${podId}/members`);
    revalidatePath(`/pods/${podId}/chat`);
  }
}

export async function createPodAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in again." };

  const parsed = createPodSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    exam: formData.get("exam"),
    subject: formData.get("subject"),
    preparationLevel: formData.get("preparationLevel"),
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

  let podId: string;
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return { error: "Supabase is not configured correctly." };
      const { data, error } = await supabase.rpc("create_pod", {
        p_name: parsed.data.name,
        p_description: parsed.data.description,
        p_exam: parsed.data.exam,
        p_subject: parsed.data.subject,
        p_preparation_level: parsed.data.preparationLevel,
      });
      if (error) throw error;
      podId = data as string;
    } else {
      podId = createPod(
        {
          name: parsed.data.name,
          description: parsed.data.description,
          exam: parsed.data.exam,
          subject: parsed.data.subject,
          preparationLevel: parsed.data.preparationLevel,
        },
        user.id,
      );
    }
  } catch (error) {
    return { error: friendlyError(error) };
  }

  revalidatePodPaths(podId);
  redirect(`/pods/${podId}?created=1`);
}

export async function joinPodAction(podId: string): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return { ok: false, error: "Supabase is not configured correctly." };
      const { error } = await supabase.rpc("join_pod", { p_pod_id: podId });
      if (error) throw error;
    } else joinPod(podId, user.id);
    publishPodEvent(podId, { type: "member.joined", podId, userId: user.id });
    revalidatePodPaths(podId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

export async function leavePodAction(podId: string): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return { ok: false, error: "Supabase is not configured correctly." };
      const { error } = await supabase.rpc("leave_pod", { p_pod_id: podId });
      if (error) throw error;
    } else leavePod(podId, user.id);
    publishPodEvent(podId, { type: "member.left", podId, userId: user.id });
    revalidatePodPaths(podId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

export async function transferOwnershipAction(
  podId: string,
  newOwnerId: string,
): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return { ok: false, error: "Supabase is not configured correctly." };
      const { error } = await supabase.rpc("transfer_pod_ownership", {
        p_pod_id: podId,
        p_new_owner_id: newOwnerId,
      });
      if (error) throw error;
    } else transferOwnership(podId, user.id, newOwnerId);
    publishPodEvent(podId, { type: "member.updated", podId, userId: user.id });
    publishPodEvent(podId, { type: "member.updated", podId, userId: newOwnerId });
    revalidatePodPaths(podId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}

export async function deletePodAction(podId: string): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return { ok: false, error: "Supabase is not configured correctly." };
      const { error } = await supabase.rpc("delete_pod", { p_pod_id: podId });
      if (error) throw error;
    } else deletePod(podId, user.id);
    publishPodEvent(podId, { type: "pod.deleted", podId });
    revalidatePodPaths(podId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}
