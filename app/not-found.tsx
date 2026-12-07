import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <Logo size="lg" />
      <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-arena-600">
        404 · Not found
      </p>
      <h1 className="mt-2 max-w-lg font-display text-4xl leading-[1.05] tracking-[-0.02em] text-ink sm:text-5xl">
        This corner of the arena doesn&apos;t exist.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        The pod may have been deleted, the link may be wrong, or you may not have access to
        this page.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/discover">
            <Compass className="h-4 w-4" />
            Discover pods
          </Link>
        </Button>
      </div>
    </div>
  );
}
