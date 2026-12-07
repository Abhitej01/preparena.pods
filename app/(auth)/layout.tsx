import Link from "next/link";
import { ArrowLeft, MessageCircle, ShieldCheck, Target, Users } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[0.92fr_1.08fr]">
      <aside className="relative hidden overflow-hidden bg-arena-900 p-10 text-white lg:flex lg:flex-col xl:p-14">
        <div className="absolute inset-0 dot-grid opacity-[0.12]" aria-hidden="true" />
        <div className="absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-arena-700/40 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-ember-500/10 blur-3xl" />

        <div className="relative">
          <Link href="/" aria-label="PrepArena home">
            <Logo variant="light" size="md" />
          </Link>
        </div>

        <div className="relative mt-auto max-w-md pb-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-arena-300">
            Study small. Go far.
          </p>
          <h2 className="mt-3 font-display text-[3.2rem] leading-[0.98] tracking-[-0.02em]">
            The best study group is the one that
            <span className="italic text-ember-300"> shows up.</span>
          </h2>
          <p className="mt-5 text-sm leading-relaxed text-arena-100/80">
            PrepArena gives JEE, NEET and UPSC aspirants a small private pod to plan,
            talk and follow through together.
          </p>

          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
            <p className="text-sm leading-relaxed text-arena-50">
              &ldquo;Seven people who expect you to show up beats a hundred people
              you&apos;ve never spoken to.&rdquo;
            </p>
            <div className="mt-3 flex items-center gap-2.5">
              <UserAvatar name="Ananya Sharma" size="sm" />
              <div>
                <p className="text-xs font-bold">Ananya Sharma</p>
                <p className="text-[11px] text-arena-300">JEE 2027 · PrepArena member</p>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 text-xs">
            {[
              { icon: Users, label: "7-member pods" },
              { icon: MessageCircle, label: "Real-time chat" },
              { icon: Target, label: "Shared goals" },
              { icon: ShieldCheck, label: "Members-only access" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center gap-2 text-arena-100/80">
                  <Icon className="h-4 w-4 text-ember-300" />
                  {item.label}
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      <main className="relative flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="lg:hidden" aria-label="PrepArena home">
            <Logo size="sm" />
          </Link>
          <Button asChild variant="ghost" size="sm" className="ml-auto gap-1.5">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>
          </Button>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-12 pt-4 sm:px-8">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>
      </main>
    </div>
  );
}
