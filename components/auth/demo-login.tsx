"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { demoLoginAction } from "@/lib/actions/auth";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { initialFormState } from "@/lib/form";

export function DemoLogin() {
  const [state, formAction, pending] = useActionState(demoLoginAction, initialFormState);

  return (
    <div className="space-y-2">
      <form action={formAction} className="grid gap-2">
        {DEMO_ACCOUNTS.map((account) => (
          <button
            key={account.key}
            type="submit"
            name="account"
            value={account.key}
            disabled={pending}
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white px-3.5 py-2.5 text-left shadow-soft transition-colors hover:border-arena-200 hover:bg-arena-50/50 disabled:opacity-60"
          >
            <span>
              <span className="block text-xs font-bold text-ink">
                {account.label} · {account.name}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                {account.email} · {account.exam}
              </span>
            </span>
            {pending ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-arena-600" />
            ) : (
              <span className="text-[11px] font-bold text-arena-700">Use account →</span>
            )}
          </button>
        ))}
      </form>
      {state.error ? <p className="text-xs text-red-600">{state.error}</p> : null}
      <p className="text-center text-[11px] text-muted-foreground">
        Password for all demo accounts: <span className="font-semibold">demo1234</span>
      </p>
    </div>
  );
}
