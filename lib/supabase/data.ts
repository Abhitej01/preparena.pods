import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DashboardData, Goal, Message, PodDetail, PodMember, PodSummary, SessionUser } from "@/lib/types";
import type { Exam } from "@/lib/constants";

type RelatedProfile = { id?: string; full_name?: string; avatar_url?: string | null; preferred_exam?: string; is_demo?: boolean; created_at?: string };
function profileName(value: unknown) {
  const profile = value as RelatedProfile | RelatedProfile[] | null;
  return (Array.isArray(profile) ? profile[0]?.full_name : profile?.full_name) ?? "Student";
}

async function client() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new AppError("UNAUTHENTICATED", "Supabase is not configured.");
  return supabase;
}

async function summaries(viewerId: string, options: {
  search?: string; exam?: Exam | "All"; onlyMine?: boolean; excludeMine?: boolean;
  preferExam?: Exam; limit?: number;
} = {}): Promise<PodSummary[]> {
  const supabase = await client();
  let query = supabase.from("pod_summaries").select("*");
  if (options.search?.trim()) {
    const q = options.search.trim().replace(/,/g, " ");
    query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%,subject.ilike.%${q}%`);
  }
  if (options.exam && options.exam !== "All") query = query.eq("exam", options.exam);
  const { data, error } = await query;
  if (error) throw error;
  const { data: memberships, error: membershipError } = await supabase
    .from("pod_members").select("pod_id, role").eq("user_id", viewerId);
  if (membershipError) throw membershipError;
  const membershipMap = new Map((memberships ?? []).map((m) => [m.pod_id, m.role]));
  let rows = (data ?? []).map((row) => ({
    ...row,
    is_member: membershipMap.has(row.id),
    membership_role: membershipMap.get(row.id) ?? null,
    member_preview: Array.isArray(row.member_preview) ? row.member_preview : [],
  })) as PodSummary[];
  if (options.onlyMine) rows = rows.filter((p) => p.is_member);
  if (options.excludeMine) rows = rows.filter((p) => !p.is_member);
  rows.sort((a, b) => {
    if (options.preferExam && a.exam !== b.exam) return a.exam === options.preferExam ? -1 : 1;
    return b.created_at.localeCompare(a.created_at);
  });
  return options.limit ? rows.slice(0, options.limit) : rows;
}

export async function listSupabasePods(viewerId: string, options = {}) {
  return summaries(viewerId, options);
}

export async function getSupabasePodSummary(podId: string, viewerId: string) {
  const supabase = await client();
  const { data, error } = await supabase
    .from("pod_summaries")
    .select("*")
    .eq("id", podId)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    // Fall back to the base tables. This keeps pod details working if the
    // view was created before the latest migration or is not exposed yet.
    const { data: pod, error: podError } = await supabase
      .from("pods")
      .select("id, name, description, exam, subject, preparation_level, created_by, created_at, is_demo")
      .eq("id", podId)
      .maybeSingle();
    if (podError) throw podError;
    if (!pod) return null;

    const [{ data: owner }, { count: memberCount }, { count: goalCount }, { data: members }, { data: membership }] =
      await Promise.all([
        supabase.from("profiles").select("full_name, avatar_url").eq("id", pod.created_by).single(),
        supabase.from("pod_members").select("id", { count: "exact", head: true }).eq("pod_id", podId),
        supabase.from("goals").select("id", { count: "exact", head: true }).eq("pod_id", podId),
        supabase.from("pod_members").select("user_id, role, profile:profiles!pod_members_user_id_fkey(id, full_name, avatar_url)").eq("pod_id", podId).order("joined_at", { ascending: true }).limit(4),
        supabase.from("pod_members").select("role").eq("pod_id", podId).eq("user_id", viewerId).maybeSingle(),
      ]);

    return {
      ...pod,
      member_count: memberCount ?? 0,
      goal_count: goalCount ?? 0,
      owner_name: owner?.full_name ?? "Student",
      owner_avatar_url: owner?.avatar_url ?? null,
      is_member: Boolean(membership),
      membership_role: membership?.role ?? null,
      member_preview: (members ?? []).map((member) => {
        const profile = Array.isArray(member.profile) ? member.profile[0] : member.profile;
        return {
          id: profile?.id ?? member.user_id,
          full_name: profile?.full_name ?? "Student",
          avatar_url: profile?.avatar_url ?? null,
        };
      }),
    } as PodSummary;
  }

  const { data: membership, error: membershipError } = await supabase
    .from("pod_members")
    .select("role")
    .eq("pod_id", podId)
    .eq("user_id", viewerId)
    .maybeSingle();
  if (membershipError) throw membershipError;

  return {
    ...data,
    is_member: Boolean(membership),
    membership_role: membership?.role ?? null,
    member_preview: Array.isArray(data.member_preview) ? data.member_preview : [],
  } as PodSummary;
}

async function goals(podId: string, viewerId: string): Promise<Goal[]> {
  const supabase = await client();
  const { data: membership } = await supabase.from("pod_members").select("id").eq("pod_id", podId).eq("user_id", viewerId).maybeSingle();
  if (!membership) throw new AppError("NOT_MEMBER", "You need to join this pod to view this.");
  const { data: rows, error } = await supabase.from("goals").select("id, pod_id, title, description, target_date, created_by, created_at, creator:profiles!goals_created_by_fkey(full_name)").eq("pod_id", podId).order("target_date", { ascending: true, nullsFirst: false }).order("created_at", { ascending: true });
  if (error) throw error;
  const ids = (rows ?? []).map((r) => r.id);
  const { data: completions } = ids.length ? await supabase.from("goal_completions").select("goal_id, user_id, completed_at, profile:profiles!goal_completions_user_id_fkey(id, full_name, avatar_url)").in("goal_id", ids).order("completed_at", { ascending: true }) : { data: [] };
  const { count: memberCount } = await supabase.from("pod_members").select("id", { count: "exact", head: true }).eq("pod_id", podId);
  return (rows ?? []).map((row) => {
    const done = (completions ?? []).filter((c) => c.goal_id === row.id);
    return {
      id: row.id, pod_id: row.pod_id, title: row.title, description: row.description,
      target_date: row.target_date, created_by: row.created_by, created_at: row.created_at,
      creator_name: profileName(row.creator),
      completed_count: done.length, member_count: memberCount ?? 0,
      completion_percent: memberCount ? (done.length / memberCount) * 100 : 0,
      completed_by_viewer: done.some((c) => c.user_id === viewerId),
      completers: done.map((c) => {
        const profile = c.profile as unknown as RelatedProfile | RelatedProfile[] | null;
        const student = Array.isArray(profile) ? profile[0] : profile;
        return {
          id: student?.id ?? "",
          full_name: student?.full_name ?? "Student",
          avatar_url: student?.avatar_url ?? null,
          completed_at: c.completed_at,
        };
      }),
    };
  });
}

export async function getSupabaseMessages(podId: string, viewerId: string, limit = 200): Promise<Message[]> {
  const supabase = await client();
  const { data: membership } = await supabase.from("pod_members").select("id").eq("pod_id", podId).eq("user_id", viewerId).maybeSingle();
  if (!membership) throw new AppError("NOT_MEMBER", "You need to join this pod to view this.");
  const { data, error } = await supabase.from("messages").select("id, pod_id, sender_id, content, created_at, sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)").eq("pod_id", podId).order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return (data ?? []).reverse().map((row) => {
    const sender = Array.isArray(row.sender) ? row.sender[0] : row.sender;
    return {
      id: row.id, pod_id: row.pod_id, sender_id: row.sender_id, content: row.content,
      created_at: row.created_at,
      sender: { id: sender?.id ?? row.sender_id, full_name: sender?.full_name ?? "Student", avatar_url: sender?.avatar_url ?? null },
    };
  });
}

export async function getSupabasePodDashboard(podId: string, viewerId: string): Promise<PodDetail> {
  const summary = await getSupabasePodSummary(podId, viewerId);
  if (!summary) throw new AppError("POD_NOT_FOUND", "This pod could not be found.");
  const supabase = await client();
  const { data: members, error } = await supabase.from("pod_members").select("role, joined_at, profile:profiles!pod_members_user_id_fkey(id, full_name, avatar_url, preferred_exam, is_demo, created_at)").eq("pod_id", podId).order("joined_at", { ascending: true });
  if (error) throw error;
  const mappedMembers = (members ?? []).map((m) => ({
    ...(Array.isArray(m.profile as unknown as RelatedProfile | RelatedProfile[])
      ? (m.profile as unknown as RelatedProfile[])[0]
      : (m.profile as unknown as RelatedProfile | null)), role: m.role, joined_at: m.joined_at,
  })) as PodMember[];
  const [podGoals, recentMessages, countResult] = await Promise.all([
    goals(podId, viewerId), getSupabaseMessages(podId, viewerId, 3),
    supabase.from("messages").select("id", { count: "exact", head: true }).eq("pod_id", podId),
  ]);
  return { ...summary, members: mappedMembers, goals: podGoals, recent_messages: recentMessages, message_count: countResult.count ?? 0 };
}

export async function getSupabasePodMembers(podId: string, viewerId: string): Promise<PodMember[]> {
  const supabase = await client();
  const { data: membership } = await supabase.from("pod_members").select("id").eq("pod_id", podId).eq("user_id", viewerId).maybeSingle();
  if (!membership) throw new AppError("NOT_MEMBER", "You need to join this pod to view this.");
  const { data, error } = await supabase.from("pod_members").select("role, joined_at, profile:profiles!pod_members_user_id_fkey(id, full_name, avatar_url, preferred_exam, is_demo, created_at)").eq("pod_id", podId).order("joined_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((m) => ({
    ...(Array.isArray(m.profile as unknown as RelatedProfile | RelatedProfile[]) ? (m.profile as unknown as RelatedProfile[])[0] : (m.profile as unknown as RelatedProfile | null)),
    role: m.role, joined_at: m.joined_at,
  })) as PodMember[];
}

export async function getSupabaseDashboard(user: SessionUser): Promise<DashboardData> {
  const [pods, recommendations, supabase] = await Promise.all([
    summaries(user.id, { onlyMine: true }),
    summaries(user.id, { excludeMine: true, preferExam: user.preferred_exam, limit: 3 }),
    client(),
  ]);
  const podIds = pods.map((p) => p.id);
  const { data: memberships } = podIds.length
    ? await supabase.from("pod_members").select("user_id").in("pod_id", podIds)
    : { data: [] };
  const { data: completions } = await supabase
    .from("goal_completions")
    .select("id")
    .eq("user_id", user.id);
  const podGoals = await Promise.all(pods.map((pod) => goals(pod.id, user.id)));
  const active = podGoals
    .flatMap((podGoalsForPod, index) =>
      podGoalsForPod
        .filter((goal) => !goal.completed_by_viewer)
        .map((goal) => ({
          ...goal,
          pod_name: pods[index].name,
          pod_exam: pods[index].exam,
        })),
    )
    .sort((a, b) => {
      if (!a.target_date && !b.target_date) return a.created_at.localeCompare(b.created_at);
      if (!a.target_date) return 1;
      if (!b.target_date) return -1;
      return a.target_date.localeCompare(b.target_date);
    });
  const peerIds = new Set((memberships ?? []).map((membership) => membership.user_id));
  peerIds.delete(user.id);
  return {
    user,
    pods,
    recommendations,
    stats: {
      pod_count: pods.length,
      peers: peerIds.size,
      goals_completed: (completions ?? []).length,
      active_goals: active.length,
    },
    active_goals: active.slice(0, 4),
  };
}

export const listSupabaseGoals = goals;
