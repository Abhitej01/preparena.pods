import { Badge } from "@/components/ui/badge";
import type { Exam } from "@/lib/constants";
import { cn } from "@/lib/utils";

const styles: Record<Exam, string> = {
  JEE: "bg-ember-100 text-ember-800",
  NEET: "bg-rose-50 text-rose-700",
  UPSC: "bg-sky-50 text-sky-700",
  Other: "bg-sand-100 text-ink-soft",
};

export function ExamBadge({ exam, className }: { exam: Exam; className?: string }) {
  return (
    <Badge className={cn("border-transparent", styles[exam], className)}>{exam}</Badge>
  );
}
