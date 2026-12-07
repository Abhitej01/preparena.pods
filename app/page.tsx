import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Lock,
  MessageCircle,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { ExamBadge } from "@/components/exam-badge";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getSessionUser } from "@/lib/db/auth/session";

const previewMembers = [
  { id: "1", full_name: "Aarav Iyer", avatar_url: null },
  { id: "2", full_name: "Ananya Sharma", avatar_url: null },
  { id: "3", full_name: "Diya Patel", avatar_url: null },
  { id: "4", full_name: "Kabir Singh", avatar_url: null },
];

const steps = [
  {
    icon: Compass,
    title: "Find your pod",
    description:
      "Browse focused communities by exam, subject and preparation level. No endless feeds. Just the right room.",
  },
  {
    icon: Users,
    title: "Join a small circle",
    description:
      "Every pod is capped at seven students. The creator becomes the owner, and every member gets a voice.",
  },
  {
    icon: Target,
    title: "Study with intent",
    description:
      "Set shared goals, mark your progress and talk through doubts in a real-time pod chat that keeps history.",
  },
];

export default async function LandingPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <header className="relative z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Logo size="md" />
          <nav className="hidden items-center gap-7 text-sm font-semibold text-ink-soft md:flex">
            <a href="#how-it-works" className="hover:text-ink">
              How it works
            </a>
            <a href="#exams" className="hover:text-ink">
              Exams
            </a>
            <a href="#why-pods" className="hover:text-ink">
              Why pods
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button
              asChild
              size="default"
              className="relative z-10 h-11 min-w-[108px] rounded-full border border-[#7e83ff]/60 bg-[#5b97ff] px-6 text-base font-black text-[#11152c] shadow-[0_10px_28px_rgba(91,151,255,0.3)] hover:bg-[#7e83ff] hover:text-[#11152c]"
            >
              <Link href="/register" aria-label="Join PrepArena">
                Join
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero-wash relative overflow-hidden">
          <div className="absolute inset-0 dot-grid opacity-[0.35]" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16 lg:pb-28 lg:pt-16">
            <div className="animate-in-up">
              <Badge className="gap-1.5 border-arena-200 bg-white/80 px-3 py-1 text-arena-800 shadow-soft">
                <Sparkles className="h-3 w-3" />
                PrepArena · powered by JupiteX
              </Badge>
              <h1 className="mt-5 max-w-xl font-display text-[3.3rem] leading-[0.96] tracking-[-0.03em] text-ink sm:text-6xl lg:text-[4.4rem]">
                Find your people.
                <br />
                <span className="italic text-arena-700">Learn together.</span>
              </h1>
              <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-ink-soft sm:text-base">
                PrepArena is the focused study space inside JupiteX. Find people
                who share your ambition, learn together and turn small daily efforts
                into bigger achievements.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="gap-2">
                  <Link href="/register">
                    Find your pod
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-arena-600" />
                  Real-time pod chat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-arena-600" />
                  Shared study goals
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-arena-600" />
                  7-member cap
                </span>
              </div>

              <div className="mt-9 flex items-center gap-4">
                <div className="flex -space-x-2">
                  {["Aarav Iyer", "Diya Patel", "Kabir Singh", "Meera Nair"].map((name) => (
                    <UserAvatar
                      key={name}
                      name={name}
                      size="sm"
                      ring
                      className="ring-2 ring-white"
                    />
                  ))}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <span className="font-bold text-ink">Built for serious study.</span>
                  <br />
                  JEE · NEET · UPSC
                </p>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md animate-in-up lg:max-w-none">
              <div className="absolute -left-5 top-10 hidden h-24 w-24 rounded-full bg-ember-200/60 blur-2xl sm:block" />
              <div className="absolute -right-6 bottom-16 hidden h-32 w-32 rounded-full bg-arena-200/60 blur-3xl sm:block" />

              <div className="relative rotate-[0.4deg] rounded-[1.75rem] border border-border bg-white p-4 shadow-lift sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-arena-900 text-sm font-bold text-ember-300">
                      RM
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink">Rotational Motion Squad</p>
                      <p className="text-[11px] text-muted-foreground">JEE · Physics · Advanced</p>
                    </div>
                  </div>
                  <ExamBadge exam="JEE" />
                </div>

                <div className="mt-4 rounded-2xl bg-sand-50 p-3">
                  <div className="flex items-start gap-2.5">
                    <UserAvatar name="Aarav Iyer" size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[11px] font-bold text-ink">Aarav</span>
                        <span className="text-[10px] text-muted-foreground">9:12 pm</span>
                      </div>
                      <p className="mt-0.5 rounded-2xl rounded-tl-md bg-white px-3 py-2 text-[12px] leading-relaxed text-ink-soft shadow-soft">
                        Dropping the rotation cheat sheet. PYQs 21–35 tonight?
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-start justify-end gap-2.5">
                    <div className="max-w-[78%]">
                      <div className="flex items-baseline justify-end gap-2">
                        <span className="text-[10px] text-muted-foreground">9:14 pm</span>
                        <span className="text-[11px] font-bold text-ink">Ananya</span>
                      </div>
                      <p className="mt-0.5 rounded-2xl rounded-tr-md bg-arena-700 px-3 py-2 text-[12px] leading-relaxed text-white shadow-soft">
                        In. I&apos;ll bring the angular momentum doubts.
                      </p>
                    </div>
                    <UserAvatar name="Ananya Sharma" size="sm" />
                  </div>
                  <div className="mt-2.5 flex items-start gap-2.5">
                    <UserAvatar name="Diya Patel" size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[11px] font-bold text-ink">Diya</span>
                        <span className="text-[10px] text-muted-foreground">9:15 pm</span>
                      </div>
                      <p className="mt-0.5 rounded-2xl rounded-tl-md bg-white px-3 py-2 text-[12px] leading-relaxed text-ink-soft shadow-soft">
                        Marked my goal. That last question was brutal.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-2xl border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink">
                      <Target className="h-3.5 w-3.5 text-arena-600" />
                      Complete Rotational Motion
                    </span>
                    <span className="text-[10px] font-semibold text-muted-foreground">3/5</span>
                  </div>
                  <Progress value={60} className="mt-2 h-1.5" />
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex -space-x-2">
                    {previewMembers.map((member) => (
                      <UserAvatar
                        key={member.id}
                        name={member.full_name}
                        size="xs"
                        ring
                        className="ring-2 ring-white"
                      />
                    ))}
                    <span className="ml-2 inline-flex h-6 items-center rounded-full bg-sand-100 px-2 text-[10px] font-bold text-muted-foreground">
                      5/7
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-arena-700">
                    <MessageCircle className="h-3 w-3" />
                    Live pod
                  </span>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-3 hidden rotate-[-2deg] rounded-2xl border border-border bg-white px-4 py-3 shadow-card sm:block">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-arena-50 text-arena-700">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-ink">Small by design</p>
                    <p className="text-[10px] text-muted-foreground">7 members max</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-white/60">
          <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-border px-5 sm:grid-cols-4 sm:px-8">
            {[
              { value: "7", label: "students per pod" },
              { value: "3", label: "exam tracks" },
              { value: "Live", label: "group chat" },
              { value: "Shared", label: "study goals" },
            ].map((item) => (
              <div key={item.label} className="px-4 py-6 text-center sm:py-7">
                <p className="font-display text-3xl leading-none text-arena-800">{item.value}</p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-arena-600">
              How it works
            </p>
            <h2 className="mt-2 font-display text-4xl tracking-[-0.02em] text-ink sm:text-5xl">
              Less distraction. More progress.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              PrepArena is built around small, private study communities.<br />
              Find a pod, commit to a group goal and show up for each other.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="relative rounded-2xl border border-border bg-white p-6 shadow-card"
                >
                  <span className="absolute right-5 top-5 font-display text-4xl leading-none text-sand-200">
                    0{index + 1}
                  </span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-arena-50 text-arena-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section id="why-pods" className="bg-arena-900 py-20 text-white lg:py-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-arena-300">
                Why small pods work ?
              </p>
              <h2 className="mt-2 font-display text-4xl leading-[1.02] tracking-[-0.02em] sm:text-5xl">
                Big rooms invite noise.
                <br />
                <span className="italic text-ember-300">Small pods inspire working.</span>
              </h2>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-arena-100/85 sm:text-base">
                Seven is big enough for different perspectives and small enough that
                everyone is expected to contribute. It is the difference between a
                group chat and a study habit.
              </p>
              <Button asChild size="lg" className="mt-7 bg-ember-300 text-ink hover:bg-ember-400">
                <Link href="/register">
                  Create your first pod
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  icon: Users,
                  title: "Accountability",
                  text: "Shared goals make progress visible without turning it into a leaderboard.",
                },
                {
                  icon: MessageCircle,
                  title: "Real conversation",
                  text: "A live chat with history, so doubts get answered and context is never lost.",
                },
                {
                  icon: Target,
                  title: "One shared finish line",
                  text: "Every goal is specific to the pod. Mark your own completion and see the group move.",
                },
                {
                  icon: Lock,
                  title: "Private by default",
                  text: "Members-only chat, goals and member lists. Discovery shows only what it needs to.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm"
                  >
                    <Icon className="h-5 w-5 text-ember-300" />
                    <h3 className="mt-3 text-sm font-bold">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-arena-100/75">
                      {item.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="exams" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-arena-600">
                Exam tracks
              </p>
              <h2 className="mt-2 font-display text-4xl tracking-[-0.02em] text-ink sm:text-5xl">
                Built for the exam you&apos;re living with.
              </h2>
            </div>
            <Button asChild variant="outline">
              <Link href="/register">
                Browse all pods
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {[
              {
                exam: "JEE" as const,
                title: "Physics, Chemistry, Maths",
                text: "PYQ squads, formula sprints and Advanced-level doubt rooms.",
                accent: "bg-ember-100 text-ember-800",
              },
              {
                exam: "NEET" as const,
                title: "Biology, Physics, Chemistry",
                text: "NCERT line-by-line groups, diagram practice and revision marathons.",
                accent: "bg-rose-50 text-rose-700",
              },
              {
                exam: "UPSC" as const,
                title: "Prelims, Essay, Optional",
                text: "Polity revision circles, editorial notes and essay exchange pods.",
                accent: "bg-sky-50 text-sky-700",
              },
            ].map((item) => (
              <div
                key={item.exam}
                className="group rounded-2xl border border-border bg-white p-6 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${item.accent}`}
                >
                  {item.exam}
                </span>
                <h3 className="mt-4 text-lg font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.text}
                </p>
                <Link
                  href="/register"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-arena-700 hover:underline"
                >
                  Find a pod
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-arena-950 px-6 py-8 text-white shadow-lift sm:px-10 sm:py-10 lg:px-14 lg:py-12">
            <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#7e83ff]/25 blur-3xl" />
            <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-[#5b97ff]/20 blur-3xl" />
            <div className="relative grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#b7c4ff]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#5b97ff]" />
                  A focused layer of JupiteX
                </div>
                <h2 className="mt-5 max-w-xl font-display text-4xl leading-[1.02] tracking-[-0.02em] sm:text-5xl">
                  You are not alone
                 <span className="block ml-32n italic text-[#7e83ff]">Learn with people</span>
                </h2>
                <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
                  Bring your JupiteX learning into a room that keeps you moving.
                  Find a pod, set the next goal and make showing up part of the plan.
                </p>
                <Button
                  asChild
                  size="lg"
                  className="mt-7 gap-2 bg-white text-arena-950 hover:bg-[#e3e9ff]"
                >
                  <Link href="/register">
                    Find your pod
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>

              <div className="relative mx-auto w-full max-w-sm rounded-[1.5rem] border border-white/15 bg-white/[0.09] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.2)] backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b7c4ff]">
                      Your next session
                    </p>
                    <p className="mt-1 text-sm font-bold">Indian Polity & Governance</p>
                  </div>
                  <span className="rounded-full bg-[#5b97ff]/20 px-2.5 py-1 text-[10px] font-bold text-[#b7c4ff]">
                    LIVE
                  </span>
                </div>
                <div className="mt-5 rounded-2xl bg-white p-4 text-ink">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-arena-600">
                        Shared goal
                      </p>
                      <p className="mt-1 text-sm font-bold">Complete 50 PYQs</p>
                    </div>
                    <p className="font-display text-2xl text-arena-700">3/5</p>
                  </div>
                  <Progress value={60} className="mt-3 h-1.5" />
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {previewMembers.slice(0, 4).map((member) => (
                        <UserAvatar
                          key={member.id}
                          name={member.full_name}
                          size="xs"
                          ring
                          className="ring-2 ring-white"
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      5 focused learners
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[11px] text-white/65">
                  <MessageCircle className="h-3.5 w-3.5 text-[#7e83ff]" />
                  One small room. A reason to return.
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#11152c] text-white">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:py-14">
          <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
            <div>
              <Logo variant="light" size="sm" />
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
                A focused study space for the people turning JupiteX learning into
                consistent progress.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#b7c4ff]">
                Built inside JupiteX
              </span>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#7e83ff]">
                PrepArena
              </p>
              <div className="mt-4 space-y-3 text-sm text-white/65">
                <a href="#how-it-works" className="block transition-colors hover:text-white">How it works</a>
                <a href="#exams" className="block transition-colors hover:text-white">Exam tracks</a>
                <a href="#why-pods" className="block transition-colors hover:text-white">Why pods</a>
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#7e83ff]">
                Start here
              </p>
              <div className="mt-4 space-y-3 text-sm text-white/65">
                <Link href="/register" className="block transition-colors hover:text-white">Find your pod</Link>
                <Link href="/pods/new" className="block transition-colors hover:text-white">Create a pod</Link>
                <Link href="/login" className="block transition-colors hover:text-white">Sign in</Link>
              </div>
            </div>
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-5 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} PrepArena · A JupiteX experience</p>
            <p>JEE · NEET · UPSC</p>
          </div>
          <div id="disclaimer" className="mt-8 border-t border-white/10 pt-6 text-white/45">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">
              Disclaimer
            </h2>
            <div className="mt-3 max-w-4xl space-y-2 text-[11px] leading-relaxed">
              <p>
                This website is a working MVP (Minimum Viable Product) developed solely for
                demonstration and showcase purposes.
              </p>
              <p>
                The JupiteX name, logo, branding, trademarks, and all associated intellectual
                property belong to their respective owners. These assets have been used
                exclusively to demonstrate how the proposed features and functionalities could
                potentially integrate with the JupiteX brand and its ecosystem.
              </p>
              <p>
                This project is an independent concept demonstration and does not imply any
                official affiliation, endorsement, partnership, or authorization by JupiteX or
                its associated entities.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
