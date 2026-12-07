"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DemoLogin } from "@/components/auth/demo-login";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { registerAction } from "@/lib/actions/auth";
import { EXAMS } from "@/lib/constants";
import { initialFormState } from "@/lib/form";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialFormState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-arena-600">
          Join PrepArena
        </p>
        <h1 className="mt-2 font-display text-4xl leading-none tracking-[-0.02em] text-ink">
          Find your study pod.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Create a profile, tell us your exam and start exploring small study circles.
        </p>
      </div>

      <form action={formAction} className="mt-7 space-y-4">
        {state.error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {state.error}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            placeholder="Ananya Sharma"
            required
            aria-invalid={Boolean(state.fieldErrors?.fullName)}
          />
          {state.fieldErrors?.fullName ? (
            <p className="text-xs text-red-600">{state.fieldErrors.fullName[0]}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
          {state.fieldErrors?.email ? (
            <p className="text-xs text-red-600">{state.fieldErrors.email[0]}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                required
                minLength={8}
                className="pr-11"
                aria-invalid={Boolean(state.fieldErrors?.password)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-sand-100 hover:text-ink"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {state.fieldErrors?.password ? (
              <p className="text-xs text-red-600">{state.fieldErrors.password[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="preferredExam">Preparing for</Label>
            <Select name="preferredExam" defaultValue="JEE">
              <SelectTrigger id="preferredExam" aria-invalid={Boolean(state.fieldErrors?.preferredExam)}>
                <SelectValue placeholder="Choose exam" />
              </SelectTrigger>
              <SelectContent>
                {EXAMS.map((exam) => (
                  <SelectItem key={exam} value={exam}>
                    {exam}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {state.fieldErrors?.preferredExam ? (
              <p className="text-xs text-red-600">{state.fieldErrors.preferredExam[0]}</p>
            ) : null}
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full gap-2" disabled={pending}>
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {pending ? "Creating account…" : "Create account"}
        </Button>

        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
          By creating an account you agree to keep pod conversations respectful and
          members-only.
        </p>
      </form>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Try the demo
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <DemoLogin />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-arena-700 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
