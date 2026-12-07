import Link from "next/link";
import { Compass, Plus, SearchX } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PodCard } from "@/components/pod-card";
import { PodFilters } from "@/components/pod-filters";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/db/auth/session";
import { EXAM_LABELS, POD_EXAMS, type PodExam } from "@/lib/constants";
import { listPodSummaries } from "@/lib/services/pods";
import { pluralize } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { listSupabasePods } from "@/lib/supabase/data";

export const metadata = {
  title: "Discover pods",
};

type SearchParams = Promise<{ q?: string; exam?: string }>;

export default async function DiscoverPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.slice(0, 80) : "";
  const exam: PodExam | "All" = POD_EXAMS.includes(params.exam as PodExam)
    ? (params.exam as PodExam)
    : "All";

  const pods = isSupabaseConfigured()
    ? await listSupabasePods(user.id, { search: query, exam })
    : listPodSummaries({ viewerId: user.id, search: query, exam });

  const hasFilters = Boolean(query) || exam !== "All";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Discover"
        title="Find your study pod."
        description="Small, focused communities for JEE, NEET and UPSC. Every pod has room for seven students, including the owner."
        actions={
          <Button asChild>
            <Link href="/pods/new">
              <Plus className="h-4 w-4" />
              Create pod
            </Link>
          </Button>
        }
      />

      <PodFilters initialQuery={query} initialExam={exam} />

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-muted-foreground">
          {pluralize(pods.length, "pod")}
          {exam !== "All" ? ` in ${EXAM_LABELS[exam]}` : ""}
          {query ? ` matching “${query}”` : ""}
        </p>
        {hasFilters ? (
          <Link href="/discover" className="text-xs font-bold text-arena-700 hover:underline">
            Clear filters
          </Link>
        ) : null}
      </div>

      {pods.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {pods.map((pod) => (
            <PodCard key={pod.id} pod={pod} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<SearchX className="h-5 w-5" />}
          title="No pods match that search"
          description="Try a different subject or exam, or create a pod and invite your study partners."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild variant="outline">
                <Link href="/discover">
                  <Compass className="h-4 w-4" />
                  Clear filters
                </Link>
              </Button>
              <Button asChild>
                <Link href="/pods/new">
                  <Plus className="h-4 w-4" />
                  Create a pod
                </Link>
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}
