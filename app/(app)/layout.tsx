import { AppSidebar, MobileHeader, MobileNav } from "@/components/app-shell";
import { requireUser } from "@/lib/db/auth/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar user={user} />
      <MobileHeader user={user} />
      <main className="lg:pl-[260px]">
        <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-10">
          {children}
        </div>
      </main>
      <MobileNav />
    </div>
  );
}
