"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "@/lib/actions/auth";
import { initialFormState } from "@/lib/form";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialFormState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-arena-600">
          Welcome back
        </p>
        <h1 className="mt-2 font-display text-4xl leading-none tracking-[-0.02em] text-ink">
          Sign in to your arena.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Pick up where you left off with your pods and shared goals.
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

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
              required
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

        <Button type="submit" size="lg" className="w-full gap-2" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to PrepArena?{" "}
        <Link href="/register" className="font-bold text-arena-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
