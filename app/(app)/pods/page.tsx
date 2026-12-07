import Link from "next/link";
import { Compass, Plus, Users } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PodCard } from "@/components/pod-card";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/db/auth/session";
import { listPodSummaries } from "@/lib/services/pods";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { listSupabasePods } from "@/lib/supabase/data";
import { pluralize } from "@/lib/utils";

export const metadata = {
  title: "My pods",
};

export default async function MyPodsPage() {
  const user = await requireUser();
  const pods = isSupabaseConfigured()
    ? await listSupabasePods(user.id, { onlyMine: true })
    : listPodSummaries({ viewerId: user.id, onlyMine: true });
  const owned = pods.filter((pod) => pod.membership_role === "owner").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My pods"
        title="Your study circles."
        description="Every pod you belong to, in one place. Open a pod to catch up on chat, shared goals and your members."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/discover">
                <Compass className="h-4 w-4" />
                Discover
              </Link>
            </Button>
            <Button asChild>
              <Link href="/pods/new">
                <Plus className="h-4 w-4" />
                Create pod
              </Link>
            </Button>
          </>
        }
      />

      {pods.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-white px-5 py-3.5 shadow-soft">
            <p className="text-sm font-semibold text-ink">{pluralize(pods.length, "pod")}</p>
            <span className="h-1 w-1 rounded-full bg-border" />
            <p className="text-sm text-muted-foreground">
              {owned > 0 ? `${owned} owned by you` : "You are a member of every pod here"}
            </p>
            <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-arena-700">
              <Users className="h-3.5 w-3.5" />
              7-member cap
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {pods.map((pod) => (
              <PodCard key={pod.id} pod={pod} />
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="You haven't joined a pod yet"
          description="Join an existing study circle or create one of your own. Pods are small by design — seven members, including the owner."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/discover">
                  <Compass className="h-4 w-4" />
                  Discover pods
                </Link>
              </Button>
              <Button asChild variant="outline">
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
