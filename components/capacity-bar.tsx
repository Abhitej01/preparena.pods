import { Progress } from "@/components/ui/progress";
import { POD_CAPACITY } from "@/lib/constants";
import { cn, formatPercent } from "@/lib/utils";

type CapacityBarProps = {
  count: number;
  capacity?: number;
  showLabel?: boolean;
  className?: string;
};

export function CapacityBar({
  count,
  capacity = POD_CAPACITY,
  showLabel = true,
  className,
}: CapacityBarProps) {
  const percent = Math.min(100, (count / capacity) * 100);
  const tone =
    count >= capacity
      ? "bg-rose-400"
      : count >= capacity - 1
        ? "bg-ember-400"
        : "bg-arena-500";

  return (
    <div className={cn("space-y-1.5", className)}>
      {showLabel ? (
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-muted-foreground">Pod capacity</span>
          <span className={cn("font-semibold", count >= capacity ? "text-rose-600" : "text-ink")}>
            {count}/{capacity}
          </span>
        </div>
      ) : null}
      <Progress
        value={percent}
        className="h-1.5 bg-sand-200"
        indicatorClassName={tone}
        aria-label={`${count} of ${capacity} member spots filled (${formatPercent(percent)})`}
      />
    </div>
  );
}
