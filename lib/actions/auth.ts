"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { DEMO_ACCOUNTS, DEMO_PASSWORD, EXAMS } from "@/lib/constants";
import { createSession, destroyCurrentSession, setSessionCookie } from "@/lib/db/auth/session";
import { friendlyError } from "@/lib/errors";
import type { FormState } from "@/lib/form";
import { authenticate, registerStudent } from "@/lib/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
  preferredExam: z.enum(EXAMS),
});

function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const flattened = error.flatten().fieldErrors;
  return Object.fromEntries(
    Object.entries(flattened).filter((entry): entry is [string, string[]] => Boolean(entry[1])),
  );
}

export async function loginAction(_state: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { error: "Supabase is not configured correctly." };

    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (error) return { error: "Email or password is incorrect." };
    redirect("/dashboard");
  }

  let userId: string;
  try {
    const user = authenticate(parsed.data.email, parsed.data.password);
    userId = user.id;
  } catch (error) {
    return { error: friendlyError(error, "Email or password is incorrect.") };
  }

  const token = createSession(userId);
  await setSessionCookie(token);
  redirect("/dashboard");
}

export async function registerAction(_state: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    preferredExam: formData.get("preferredExam"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { error: "Supabase is not configured correctly." };

    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          preferred_exam: parsed.data.preferredExam,
        },
      },
    });
    if (error) return { error: error.message };
    redirect("/dashboard");
  }

  let userId: string;
  try {
    const user = registerStudent(parsed.data);
    userId = user.id;
  } catch (error) {
    return { error: friendlyError(error) };
  }

  const token = createSession(userId);
  await setSessionCookie(token);
  redirect("/dashboard");
}

export async function demoLoginAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const key = String(formData.get("account") ?? "");
  const account = DEMO_ACCOUNTS.find((entry) => entry.key === key);
  if (!account) return { error: "Demo account not found." };

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { error: "Supabase is not configured correctly." };

    const { error } = await supabase.auth.signInWithPassword({
      email: account.email,
      password: DEMO_PASSWORD,
    });
    if (error) return { error: "Could not sign in to the demo account." };
    redirect("/dashboard");
  }

  let userId: string;
  try {
    const user = authenticate(account.email, DEMO_PASSWORD);
    userId = user.id;
  } catch (error) {
    return { error: friendlyError(error, "Could not sign in to the demo account.") };
  }

  const token = createSession(userId);
  await setSessionCookie(token);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) await supabase.auth.signOut();
    redirect("/");
  }

  await destroyCurrentSession();
  redirect("/");
}
