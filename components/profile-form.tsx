"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save } from "lucide-react";

import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateProfileAction } from "@/lib/actions/profile";
import { EXAMS } from "@/lib/constants";
import { initialFormState } from "@/lib/form";
import type { SessionUser } from "@/lib/types";

export function ProfileForm({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateProfileAction, initialFormState);
  const [name, setName] = useState(user.full_name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url ?? "");

  useEffect(() => {
    if (state.success) router.refresh();
  }, [state.success, router]);

  return (
    <form action={formAction} className="rounded-2xl border border-border bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-center gap-4">
        <UserAvatar name={name || user.full_name} src={avatarUrl || null} size="xl" />
        <div>
          <h2 className="text-sm font-bold text-ink">Profile photo</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Paste an image URL, or leave it blank to use your initials.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {state.error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {state.error}
          </div>
        ) : null}
        {state.success ? (
          <div className="flex items-center gap-2 rounded-xl border border-arena-200 bg-arena-50 px-3.5 py-2.5 text-sm font-semibold text-arena-800">
            <CheckCircle2 className="h-4 w-4" />
            {state.success}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full name</Label>
          <Input
            id="fullName"
            name="fullName"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
            aria-invalid={Boolean(state.fieldErrors?.fullName)}
          />
          {state.fieldErrors?.fullName ? (
            <p className="text-xs text-red-600">{state.fieldErrors.fullName[0]}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="preferredExam">Preparing for</Label>
          <Select name="preferredExam" defaultValue={user.preferred_exam}>
            <SelectTrigger
              id="preferredExam"
              aria-invalid={Boolean(state.fieldErrors?.preferredExam)}
            >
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
          ) : (
            <p className="text-[11px] text-muted-foreground">
              Used to recommend pods. You can still join any pod.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="avatarUrl">Avatar URL (optional)</Label>
          <Input
            id="avatarUrl"
            name="avatarUrl"
            value={avatarUrl}
            onChange={(event) => setAvatarUrl(event.target.value)}
            placeholder="https://example.com/photo.jpg"
            maxLength={500}
            aria-invalid={Boolean(state.fieldErrors?.avatarUrl)}
          />
          {state.fieldErrors?.avatarUrl ? (
            <p className="text-xs text-red-600">{state.fieldErrors.avatarUrl[0]}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-[11px] text-muted-foreground">
          Email is fixed for this account: <span className="font-semibold">{user.email}</span>
        </p>
        <Button type="submit" className="gap-2" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
