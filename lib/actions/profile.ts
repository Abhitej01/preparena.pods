"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/db/auth/session";
import { EXAMS } from "@/lib/constants";
import { friendlyError } from "@/lib/errors";
import type { FormState } from "@/lib/form";
import { updateProfile } from "@/lib/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  preferredExam: z.enum(EXAMS),
  avatarUrl: z
    .string()
    .trim()
    .max(500, "Avatar URL must be 500 characters or fewer.")
    .refine((value) => !value || /^https?:\/\//i.test(value), {
      message: "Avatar URL must start with http:// or https://.",
    })
    .optional(),
});

export async function updateProfileAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in again." };

  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    preferredExam: formData.get("preferredExam"),
    avatarUrl: formData.get("avatarUrl") ?? "",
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
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return { error: "Supabase is not configured correctly." };
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: parsed.data.fullName,
          avatar_url: parsed.data.avatarUrl || null,
          preferred_exam: parsed.data.preferredExam,
        })
        .eq("id", user.id);
      if (error) throw error;
    } else {
      updateProfile(user.id, {
        fullName: parsed.data.fullName,
        avatarUrl: parsed.data.avatarUrl || null,
        preferredExam: parsed.data.preferredExam,
      });
    }
    revalidatePath("/profile");
    revalidatePath("/dashboard");
    revalidatePath("/pods");
    return { success: "Profile updated." };
  } catch (error) {
    return { error: friendlyError(error) };
  }
}
