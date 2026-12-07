import type { Exam, PreparationLevel } from "@/lib/constants";

export type SeedUser = {
  key: string;
  name: string;
  email: string;
  exam: Exam;
};

export type SeedMessage = {
  user: string;
  content: string;
  minutesAgo: number;
};

export type SeedGoal = {
  title: string;
  description: string;
  targetInDays: number;
  createdBy: string;
  completedBy: string[];
};

export type SeedPod = {
  name: string;
  description: string;
  exam: Exam;
  subject: string;
  preparationLevel: PreparationLevel;
  owner: string;
  members: string[];
  isDemo?: boolean;
  createdDaysAgo?: number;
  goals: SeedGoal[];
  messages: SeedMessage[];
};

export const SEED_USERS: SeedUser[] = [
  { key: "ananya", name: "Ananya Sharma", email: "ananya@preparena.demo", exam: "JEE" },
  { key: "rohan", name: "Rohan Mehta", email: "rohan@preparena.demo", exam: "JEE" },
  { key: "aarav", name: "Aarav Iyer", email: "aarav@preparena.demo", exam: "JEE" },
  { key: "diya", name: "Diya Patel", email: "diya@preparena.demo", exam: "JEE" },
  { key: "kabir", name: "Kabir Singh", email: "kabir@preparena.demo", exam: "JEE" },
  { key: "vihaan", name: "Vihaan Joshi", email: "vihaan@preparena.demo", exam: "JEE" },
  { key: "riya", name: "Riya Bansal", email: "riya@preparena.demo", exam: "JEE" },
  { key: "meera", name: "Meera Nair", email: "meera@preparena.demo", exam: "NEET" },
  { key: "ishaan", name: "Ishaan Verma", email: "ishaan@preparena.demo", exam: "NEET" },
  { key: "saanvi", name: "Saanvi Reddy", email: "saanvi@preparena.demo", exam: "NEET" },
  { key: "tara", name: "Tara Menon", email: "tara@preparena.demo", exam: "NEET" },
  { key: "aditya", name: "Aditya Rao", email: "aditya@preparena.demo", exam: "NEET" },
  { key: "arjun", name: "Arjun Das", email: "arjun@preparena.demo", exam: "UPSC" },
  { key: "naina", name: "Naina Kapoor", email: "naina@preparena.demo", exam: "UPSC" },
  { key: "dev", name: "Dev Malhotra", email: "dev@preparena.demo", exam: "UPSC" },
  { key: "zoya", name: "Zoya Khan", email: "zoya@preparena.demo", exam: "UPSC" },
];

export const SEED_PODS: SeedPod[] = [
  {
    name: "Rotational Motion Squad",
    description:
      "A focused JEE Advanced pod for rotational mechanics. We solve one PYQ set every evening, share short notes and keep each other accountable.",
    exam: "JEE",
    subject: "Physics",
    preparationLevel: "Advanced",
    owner: "aarav",
    members: ["aarav", "ananya", "diya", "kabir", "vihaan"],
    createdDaysAgo: 18,
    goals: [
      {
        title: "Complete Rotational Motion",
        description:
          "Finish the chapter, revise the formula sheet and solve the assigned PYQ set before Friday.",
        targetInDays: 3,
        createdBy: "aarav",
        completedBy: ["aarav", "ananya", "diya"],
      },
      {
        title: "Solve 50 previous-year questions",
        description: "Split across two sittings. Post the question numbers you get stuck on.",
        targetInDays: 5,
        createdBy: "ananya",
        completedBy: ["kabir", "vihaan"],
      },
      {
        title: "Revise the formula sheet",
        description: "One clean pass through torque, angular momentum and rolling motion.",
        targetInDays: 2,
        createdBy: "diya",
        completedBy: [],
      },
    ],
    messages: [
      {
        user: "aarav",
        content:
          "Morning everyone! Dropping the rotation cheat sheet here — we'll solve PYQs 21–35 today.",
        minutesAgo: 1580,
      },
      {
        user: "diya",
        content: "Just finished the torque problems. The pulley ones finally make sense 😮‍💨",
        minutesAgo: 1540,
      },
      {
        user: "ananya",
        content: "Can we do a quick doubt on angular momentum conservation before the mock?",
        minutesAgo: 1495,
      },
      {
        user: "kabir",
        content: "I'm in. 8:30 PM works?",
        minutesAgo: 1470,
      },
      {
        user: "aarav",
        content: "8:30 it is. Goal updated — mark it once you're done with the set.",
        minutesAgo: 260,
      },
      {
        user: "diya",
        content: "Added my notes to the goal description. Let's keep the streak alive.",
        minutesAgo: 190,
      },
      {
        user: "ananya",
        content: "Marked my completion. That last question was brutal but worth it.",
        minutesAgo: 64,
      },
      {
        user: "vihaan",
        content: "I'll catch up on the recording tonight. Save me a seat.",
        minutesAgo: 28,
      },
      {
        user: "aarav",
        content: "Always. Two spots left in the pod — invite someone who'll actually show up.",
        minutesAgo: 12,
      },
    ],
  },
  {
    name: "Organic Chemistry Lab",
    description:
      "Mechanisms, name reactions and lots of silly mnemonics. A relaxed JEE Chemistry pod for people who want to stop fearing organic.",
    exam: "JEE",
    subject: "Chemistry",
    preparationLevel: "Intermediate",
    owner: "diya",
    members: ["diya", "ananya", "rohan", "riya"],
    createdDaysAgo: 12,
    goals: [
      {
        title: "Finish GOC revision",
        description: "Acidity, basicity, resonance and hyperconjugation — one full pass.",
        targetInDays: 4,
        createdBy: "diya",
        completedBy: ["diya", "ananya"],
      },
      {
        title: "Master 30 name reactions",
        description: "Make a one-page map for each reaction family.",
        targetInDays: 7,
        createdBy: "riya",
        completedBy: ["riya"],
      },
    ],
    messages: [
      {
        user: "diya",
        content: "Today's challenge: explain the Cannizzaro reaction without looking at notes.",
        minutesAgo: 1320,
      },
      {
        user: "rohan",
        content: "I can do the mechanism but I always forget the conditions. Making a flashcard now.",
        minutesAgo: 1275,
      },
      {
        user: "riya",
        content: "Dropping my name-reaction map here after dinner. It's colour-coded, obviously.",
        minutesAgo: 1210,
      },
      {
        user: "ananya",
        content: "Colour-coded notes are the only notes I trust. Send it over!",
        minutesAgo: 1180,
      },
      {
        user: "diya",
        content: "GOC goal is at 2/4. Let's get one more completion before the weekend.",
        minutesAgo: 95,
      },
    ],
  },
  {
    name: "JEE Main 2027 Sprint",
    description:
      "A full pod of seven serious JEE aspirants doing daily math sprints, weekly mocks and honest post-mortems. Currently full.",
    exam: "JEE",
    subject: "Mathematics",
    preparationLevel: "Intermediate",
    owner: "riya",
    members: ["riya", "aarav", "diya", "kabir", "vihaan", "ananya", "rohan"],
    createdDaysAgo: 30,
    goals: [
      {
        title: "Complete Calculus mock set",
        description: "Timed 45-minute set followed by a 15-minute error review.",
        targetInDays: 2,
        createdBy: "riya",
        completedBy: ["riya", "aarav", "ananya"],
      },
      {
        title: "Daily 20-minute formula sprint",
        description: "Five days. Twenty minutes. No phone. Just formulas and flashcard recall.",
        targetInDays: 5,
        createdBy: "kabir",
        completedBy: ["riya", "kabir", "vihaan", "rohan"],
      },
    ],
    messages: [
      {
        user: "riya",
        content: "Mock scores are in the sheet. Post-mortem at 9, bring your silliest mistake.",
        minutesAgo: 760,
      },
      {
        user: "kabir",
        content: "Mine was a sign error in the very first integral. Silliest mistake secured.",
        minutesAgo: 720,
      },
      {
        user: "ananya",
        content: "I lost 8 marks to time management. Adding a timer to every practice set now.",
        minutesAgo: 660,
      },
    ],
  },
  {
    name: "NEET Biology Blitz",
    description:
      "NCERT line-by-line, diagram practice and weekly PYQ marathons. Built for NEET aspirants who want a calm, consistent study rhythm.",
    exam: "NEET",
    subject: "Biology",
    preparationLevel: "Intermediate",
    owner: "meera",
    members: ["meera", "ishaan", "saanvi", "tara", "aditya"],
    createdDaysAgo: 21,
    goals: [
      {
        title: "Finish Human Physiology diagrams",
        description: "Label every major diagram from the NCERT chapters and self-test.",
        targetInDays: 6,
        createdBy: "meera",
        completedBy: ["meera", "ishaan", "saanvi"],
      },
      {
        title: "NEET Biology PYQ marathon",
        description: "Two 45-question sets this week. Review every wrong option.",
        targetInDays: 4,
        createdBy: "tara",
        completedBy: ["tara", "aditya"],
      },
    ],
    messages: [
      {
        user: "meera",
        content: "NCERT pages 312–340 tonight. I'll post the 10 most confusing lines afterwards.",
        minutesAgo: 900,
      },
      {
        user: "ishaan",
        content: "The nephron diagram is going to be the end of me. Making a blank copy to fill in.",
        minutesAgo: 840,
      },
      {
        user: "saanvi",
        content: "Blank diagram practice is elite. I'll add a few for plant physiology too.",
        minutesAgo: 800,
      },
      {
        user: "tara",
        content: "PYQ marathon goal is at 2/5. Let's close it by Sunday.",
        minutesAgo: 140,
      },
    ],
  },
  {
    name: "NEET Physics Doubt Den",
    description:
      "A small pod for the physics questions that never make it into the group chat. We work through one doubt at a time, slowly.",
    exam: "NEET",
    subject: "Physics",
    preparationLevel: "Advanced",
    owner: "ishaan",
    members: ["ishaan", "meera", "tara"],
    createdDaysAgo: 9,
    goals: [
      {
        title: "Clear Rotational Dynamics doubts",
        description: "Bring one unresolved question each. We solve them together on a call.",
        targetInDays: 3,
        createdBy: "ishaan",
        completedBy: ["ishaan"],
      },
    ],
    messages: [
      {
        user: "ishaan",
        content: "Starting with the rolling-without-slipping doubt from yesterday. Anyone else stuck?",
        minutesAgo: 410,
      },
      {
        user: "tara",
        content: "Yes — the condition for pure rolling still trips me up. Can we draw it out?",
        minutesAgo: 380,
      },
    ],
  },
  {
    name: "UPSC Prelims 2027",
    description:
      "A disciplined UPSC pod for prelims 2027. We revise one NCERT chapter a day and share crisp current-affairs notes every Sunday.",
    exam: "UPSC",
    subject: "Polity",
    preparationLevel: "Intermediate",
    owner: "arjun",
    members: ["arjun", "naina", "dev", "zoya"],
    createdDaysAgo: 25,
    goals: [
      {
        title: "Complete Polity NCERT revision",
        description: "Chapters 1–6, with margin notes and one-page summaries.",
        targetInDays: 5,
        createdBy: "arjun",
        completedBy: ["arjun", "naina"],
      },
      {
        title: "Weekly editorial notes",
        description: "Three editorials, one page of notes, no copy-pasting.",
        targetInDays: 2,
        createdBy: "dev",
        completedBy: ["dev", "zoya", "arjun"],
      },
    ],
    messages: [
      {
        user: "arjun",
        content: "Polity revision check-in: where is everyone on the chapters?",
        minutesAgo: 1100,
      },
      {
        user: "naina",
        content: "Finished chapters 1–4. Federalism is taking longer than I planned.",
        minutesAgo: 1050,
      },
      {
        user: "zoya",
        content: "Same. I'm making a one-page map for the constitutional bodies to speed things up.",
        minutesAgo: 1000,
      },
      {
        user: "dev",
        content: "Editorial notes are done for the week. Sharing the doc in a bit.",
        minutesAgo: 210,
      },
    ],
  },
  {
    name: "UPSC Essay Circle",
    description:
      "A quiet, high-trust pod for essay practice. We exchange one essay a week and give specific, kind feedback.",
    exam: "UPSC",
    subject: "Essay",
    preparationLevel: "Advanced",
    owner: "naina",
    members: ["naina", "arjun"],
    createdDaysAgo: 6,
    goals: [
      {
        title: "Draft 2 essays this week",
        description: "One philosophy essay and one economy essay. Exchange drafts on Saturday.",
        targetInDays: 4,
        createdBy: "naina",
        completedBy: ["naina"],
      },
    ],
    messages: [
      {
        user: "naina",
        content: "Saturday exchange works for me. Let's keep feedback to three concrete points.",
        minutesAgo: 300,
      },
      {
        user: "arjun",
        content: "Deal. I'll bring the economy essay — it needs the most work.",
        minutesAgo: 250,
      },
    ],
  },
  {
    name: "Modern History Collective",
    description:
      "Timelines, flashcards and story-first revision for UPSC Modern History. Beginners welcome — we build the base together.",
    exam: "UPSC",
    subject: "History",
    preparationLevel: "Beginner",
    owner: "dev",
    members: ["dev", "zoya", "naina", "arjun"],
    createdDaysAgo: 15,
    goals: [
      {
        title: "Modern History timeline flashcards",
        description: "One deck covering 1857–1947. Add five cards each and share the deck.",
        targetInDays: 8,
        createdBy: "dev",
        completedBy: ["dev", "zoya"],
      },
    ],
    messages: [
      {
        user: "dev",
        content: "Starting the timeline deck with the 1857 revolt. Adding five cards tonight.",
        minutesAgo: 620,
      },
      {
        user: "zoya",
        content: "I'll take the 1885–1919 period. The dates stick better when they're in a story.",
        minutesAgo: 590,
      },
    ],
  },
  {
    name: "JEE Physics Zero to Hero",
    description:
      "A beginner-friendly JEE Physics pod. We rebuild the basics without judgement, one concept and one problem set at a time.",
    exam: "JEE",
    subject: "Physics",
    preparationLevel: "Beginner",
    owner: "ananya",
    members: ["ananya", "rohan"],
    createdDaysAgo: 4,
    goals: [
      {
        title: "Build Physics formula confidence",
        description: "Ten core formulas a day, explained out loud without looking at notes.",
        targetInDays: 6,
        createdBy: "ananya",
        completedBy: ["ananya"],
      },
    ],
    messages: [
      {
        user: "ananya",
        content: "Welcome! No silly questions here. What's one topic you've been avoiding?",
        minutesAgo: 220,
      },
      {
        user: "rohan",
        content: "Kinematics graphs. I can solve the equations but the graphs confuse me.",
        minutesAgo: 180,
      },
    ],
  },
  {
    name: "NEET Chemistry Crash",
    description:
      "A fast, friendly NEET Chemistry pod for revision season. Short sessions, high recall, zero judgement.",
    exam: "NEET",
    subject: "Chemistry",
    preparationLevel: "Beginner",
    owner: "saanvi",
    members: ["saanvi", "meera", "aditya"],
    createdDaysAgo: 7,
    goals: [
      {
        title: "Organic mechanisms practice",
        description: "Ten mechanisms, drawn from memory, then checked against the NCERT.",
        targetInDays: 3,
        createdBy: "saanvi",
        completedBy: ["saanvi", "meera"],
      },
    ],
    messages: [
      {
        user: "saanvi",
        content: "Today's mechanism: aldol condensation. Draw it once from memory before checking.",
        minutesAgo: 340,
      },
      {
        user: "meera",
        content: "Did it. Forgot the enolate step, but the second attempt was clean.",
        minutesAgo: 310,
      },
    ],
  },
];

export const SEED_USER_EMAILS = SEED_USERS.map((user) => user.email);
