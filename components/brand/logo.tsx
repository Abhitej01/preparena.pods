import Image from "next/image";

import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  variant?: "dark" | "light";
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
};

const logoSizes = {
  sm: "max-w-[112px]",
  md: "max-w-[151px]",
  lg: "max-w-[189px]",
};

export function Logo({
  className,
  variant = "dark",
  showWordmark = true,
  size = "md",
}: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <Image
        src="/jupitex-logo-mark.png"
        alt="JupiteX"
        width={302}
        height={80}
        priority
        className={cn("h-auto w-auto object-contain", logoSizes[size])}
      />
      {showWordmark ? (
        <>
          <span
            className={cn(
              "h-7 w-px",
              variant === "light" ? "bg-white/25" : "bg-arena-200",
            )}
            aria-hidden="true"
          />
          <span
            className={cn(
              "text-lg font-black tracking-[-0.04em]",
              variant === "light" ? "text-white" : "text-ink",
            )}
          >
            PrepArena
          </span>
        </>
      ) : null}
    </span>
  );
}
