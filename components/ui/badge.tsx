import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-arena-50 text-arena-800",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border bg-white text-ink-soft",
        accent: "border-transparent bg-ember-100 text-ember-800",
        muted: "border-transparent bg-sand-100 text-muted-foreground",
        destructive: "border-transparent bg-red-50 text-red-700",
        blue: "border-transparent bg-sky-50 text-sky-700",
        rose: "border-transparent bg-rose-50 text-rose-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
