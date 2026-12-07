export const POD_CAPACITY = 7;

export const EXAMS = ["JEE", "NEET", "UPSC", "Other"] as const;
export const POD_EXAMS = ["JEE", "NEET", "UPSC"] as const;
export const PREPARATION_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

export type Exam = (typeof EXAMS)[number];
export type PodExam = (typeof POD_EXAMS)[number];
export type PreparationLevel = (typeof PREPARATION_LEVELS)[number];
export type PodRole = "owner" | "member";

export const EXAM_LABELS: Record<Exam, string> = {
  JEE: "JEE",
  NEET: "NEET",
  UPSC: "UPSC",
  Other: "Other",
};

export const SUBJECT_SUGGESTIONS: Record<Exam, string[]> = {
  JEE: ["Physics", "Chemistry", "Mathematics", "Mixed"],
  NEET: ["Biology", "Physics", "Chemistry", "Mixed"],
  UPSC: ["Polity", "History", "Geography", "Essay", "Current Affairs", "Mixed"],
  Other: ["General"],
};

export const DEMO_PASSWORD = "demo1234";

export const DEMO_ACCOUNTS = [
  {
    key: "studentA" as const,
    name: "Ananya Sharma",
    email: "ananya@preparena.demo",
    exam: "JEE" as Exam,
    label: "Student A",
  },
  {
    key: "studentB" as const,
    name: "Rohan Mehta",
    email: "rohan@preparena.demo",
    exam: "JEE" as Exam,
    label: "Student B",
  },
];

export const APP_NAME = "PrepArena";
export const APP_TAGLINE = "Study pods for serious aspirants.";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "layout-dashboard" },
  { href: "/discover", label: "Discover pods", icon: "compass" },
  { href: "/pods", label: "My pods", icon: "users" },
  { href: "/profile", label: "Profile", icon: "user-round" },
] as const;
