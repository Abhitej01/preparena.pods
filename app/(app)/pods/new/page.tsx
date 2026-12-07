import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { CreatePodForm } from "@/components/pods/create-pod-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/db/auth/session";

export const metadata = {
  title: "Create a pod",
};

export default async function CreatePodPage() {
  await requireUser();

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit gap-1.5">
        <Link href="/pods">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to my pods
        </Link>
      </Button>

      <PageHeader
        eyebrow="New pod"
        title="Start a study circle."
        description="Create a focused space for your exam, set the tone and invite up to six students who will show up."
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <CreatePodForm />

        <aside className="space-y-4 lg:sticky lg:top-8">
          <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
            <h2 className="text-sm font-bold text-ink">What makes a good pod?</h2>
            <ul className="mt-3 space-y-3 text-xs leading-relaxed text-muted-foreground">
              <li className="flex gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-arena-500" />
                <span>
                  <span className="font-semibold text-ink">A narrow focus.</span> “JEE Advanced
                  rotational mechanics” beats “JEE preparation”.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-arena-500" />
                <span>
                  <span className="font-semibold text-ink">A clear rhythm.</span> Say when you
                  meet and how often you check in.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-arena-500" />
                <span>
                  <span className="font-semibold text-ink">Seven, not seventy.</span> Small
                  groups keep everyone accountable.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl bg-arena-900 p-5 text-white">
            <p className="font-display text-2xl leading-tight">
              The pod is only as good as the <span className="italic text-ember-300">first goal.</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-arena-100/80">
              After creating your pod, add a specific shared goal. It gives everyone something
              concrete to work towards together.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
