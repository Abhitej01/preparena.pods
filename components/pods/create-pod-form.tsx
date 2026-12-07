"use client";

import { useActionState, useState } from "react";
import { BookOpen, Loader2, Plus, Sparkles } from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import { createPodAction } from "@/lib/actions/pods";
import { EXAMS, PREPARATION_LEVELS, SUBJECT_SUGGESTIONS, type Exam } from "@/lib/constants";
import { initialFormState } from "@/lib/form";
import { cn } from "@/lib/utils";

export function CreatePodForm() {
  const [state, formAction, pending] = useActionState(createPodAction, initialFormState);
  const [exam, setExam] = useState<Exam>("JEE");
  const [subject, setSubject] = useState("");
  const [descriptionLength, setDescriptionLength] = useState(0);

  const suggestions = SUBJECT_SUGGESTIONS[exam];

  return (
    <form action={formAction} className="space-y-6">
      {state.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      ) : null}

      <section className="rounded-2xl border border-border bg-white p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-arena-50 text-arena-700">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-ink">The basics</h2>
            <p className="text-xs text-muted-foreground">Give your pod a clear identity.</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Pod name</Label>
            <Input
              id="name"
              name="name"
              placeholder="e.g. Rotational Motion Squad"
              maxLength={60}
              required
              aria-invalid={Boolean(state.fieldErrors?.name)}
            />
            {state.fieldErrors?.name ? (
              <p className="text-xs text-red-600">{state.fieldErrors.name[0]}</p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Specific names attract the right study partners. 3–60 characters.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">What is this pod for?</Label>
            <Textarea
              id="description"
              name="description"
              placeholder="Describe the subject, the rhythm and who should join. Mention how often you meet and what you expect from members."
              rows={4}
              maxLength={600}
              required
              onChange={(event) => setDescriptionLength(event.target.value.length)}
              aria-invalid={Boolean(state.fieldErrors?.description)}
            />
            <div className="flex items-center justify-between gap-2">
              {state.fieldErrors?.description ? (
                <p className="text-xs text-red-600">{state.fieldErrors.description[0]}</p>
              ) : (
                <p className="text-[11px] text-muted-foreground">At least 10 characters.</p>
              )}
              <p className="text-[11px] text-muted-foreground">{descriptionLength}/600</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ember-100 text-ember-700">
            <BookOpen className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-ink">Study focus</h2>
            <p className="text-xs text-muted-foreground">
              Help students find the pod that fits.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="exam">Exam</Label>
            <Select
              name="exam"
              value={exam}
              onValueChange={(value) => {
                setExam(value as Exam);
                setSubject("");
              }}
            >
              <SelectTrigger id="exam" aria-invalid={Boolean(state.fieldErrors?.exam)}>
                <SelectValue placeholder="Choose exam" />
              </SelectTrigger>
              <SelectContent>
                {EXAMS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {state.fieldErrors?.exam ? (
              <p className="text-xs text-red-600">{state.fieldErrors.exam[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="preparationLevel">Preparation level</Label>
            <Select name="preparationLevel" defaultValue="Intermediate">
              <SelectTrigger
                id="preparationLevel"
                aria-invalid={Boolean(state.fieldErrors?.preparationLevel)}
              >
                <SelectValue placeholder="Choose level" />
              </SelectTrigger>
              <SelectContent>
                {PREPARATION_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {state.fieldErrors?.preparationLevel ? (
              <p className="text-xs text-red-600">{state.fieldErrors.preparationLevel[0]}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            name="subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder={`e.g. ${suggestions[0]}`}
            maxLength={40}
            required
            aria-invalid={Boolean(state.fieldErrors?.subject)}
          />
          {state.fieldErrors?.subject ? (
            <p className="text-xs text-red-600">{state.fieldErrors.subject[0]}</p>
          ) : null}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setSubject(suggestion)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  subject === suggestion
                    ? "border-arena-300 bg-arena-50 text-arena-800"
                    : "border-border bg-white text-muted-foreground hover:border-arena-200 hover:bg-arena-50",
                )}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="rounded-2xl border border-dashed border-border bg-sand-50/70 px-5 py-4 text-xs leading-relaxed text-muted-foreground">
        <span className="font-bold text-ink">You will be the owner.</span> As owner, you can
        create shared goals, transfer ownership and delete the pod. A pod holds a maximum of
        seven students, including you — so six others can join.
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button type="submit" size="lg" className="gap-2" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {pending ? "Creating pod…" : "Create pod"}
        </Button>
      </div>
    </form>
  );
}
