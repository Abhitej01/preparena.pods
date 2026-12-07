import * as React from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[96px] w-full resize-none rounded-xl border border-input bg-white px-3.5 py-3 text-sm text-foreground shadow-soft transition-colors placeholder:text-muted-foreground/70 focus-visible:border-arena-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-100 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
