import type { Exam, PodRole, PreparationLevel } from "@/lib/constants";

export type Profile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  preferred_exam: Exam;
  is_demo: boolean;
  created_at: string;
};

export type SessionUser = Profile & {
  email: string;
};

export type PodSummary = {
  id: string;
  name: string;
  description: string;
  exam: Exam;
  subject: string;
  preparation_level: PreparationLevel;
  created_by: string;
  created_at: string;
  is_demo: boolean;
  member_count: number;
  goal_count: number;
  owner_name: string;
  owner_avatar_url: string | null;
  is_member: boolean;
  membership_role: PodRole | null;
  member_preview: Array<{
    id: string;
    full_name: string;
    avatar_url: string | null;
  }>;
};

export type PodMember = Profile & {
  role: PodRole;
  joined_at: string;
};

export type MessageSender = {
  id: string;
  full_name: string;
  avatar_url: string | null;
};

export type Message = {
  id: string;
  pod_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender: MessageSender;
};

export type GoalCompleter = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  completed_at: string;
};

export type Goal = {
  id: string;
  pod_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  created_by: string;
  created_at: string;
  creator_name: string;
  completed_count: number;
  member_count: number;
  completion_percent: number;
  completed_by_viewer: boolean;
  completers: GoalCompleter[];
};

export type PodDetail = PodSummary & {
  members: PodMember[];
  goals: Goal[];
  recent_messages: Message[];
  message_count: number;
};

export type DashboardData = {
  user: SessionUser;
  pods: PodSummary[];
  recommendations: PodSummary[];
  stats: {
    pod_count: number;
    peers: number;
    goals_completed: number;
    active_goals: number;
  };
  active_goals: Array<
    Goal & {
      pod_name: string;
      pod_exam: Exam;
    }
  >;
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export type RealtimeEvent =
  | { type: "connected"; at: string }
  | { type: "message.created"; podId: string; message: Message }
  | { type: "goal.created"; podId: string; goalId: string }
  | { type: "goal.completion"; podId: string; goalId: string; userId: string }
  | { type: "member.joined"; podId: string; userId: string }
  | { type: "member.left"; podId: string; userId: string }
  | { type: "member.updated"; podId: string; userId: string }
  | { type: "pod.deleted"; podId: string };
