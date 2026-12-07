"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { EXAM_LABELS, POD_EXAMS, type PodExam } from "@/lib/constants";
import { cn } from "@/lib/utils";

type ExamFilter = PodExam | "All";

export function PodFilters({
  initialQuery,
  initialExam,
}: {
  initialQuery: string;
  initialExam: ExamFilter;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [exam, setExam] = useState<ExamFilter>(initialExam);
  const [isPending, startTransition] = useTransition();
  const initialRender = useRef(true);

  function navigate(nextQuery: string, nextExam: ExamFilter) {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextExam !== "All") params.set("exam", nextExam);
    const suffix = params.toString();
    startTransition(() => {
      router.push(`/discover${suffix ? `?${suffix}` : ""}`);
    });
  }

  useEffect(() => {
    if (initialRender.current) {
      initialRender.current = false;
      return;
    }
    if (query === initialQuery) return;
    const timer = setTimeout(() => navigate(query, exam), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function chooseExam(nextExam: ExamFilter) {
    setExam(nextExam);
    navigate(query, nextExam);
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by pod name, subject or description…"
          className="h-12 pl-10 pr-10 text-sm"
          aria-label="Search pods"
        />
        {isPending ? (
          <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-arena-600" />
        ) : query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              navigate("", exam);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-sand-100 hover:text-ink"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["All", ...POD_EXAMS] as ExamFilter[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => chooseExam(item)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors",
              exam === item
                ? "border-arena-900 bg-arena-900 text-white"
                : "border-border bg-white text-ink-soft hover:border-arena-200 hover:bg-arena-50",
            )}
          >
            {item === "All" ? "All exams" : EXAM_LABELS[item]}
          </button>
        ))}
      </div>
    </div>
  );
}
