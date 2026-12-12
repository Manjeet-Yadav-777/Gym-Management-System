import type { ReactNode } from "react"
import { Dumbbell } from "lucide-react"

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div className="pointer-events-none absolute -top-36 left-1/2 size-[30rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative w-full max-w-[420px] space-y-8">
        <div className="flex items-center justify-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 text-zinc-950 shadow-sm">
            <Dumbbell className="size-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">DumbleBee</span>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-7 shadow-sm sm:p-9">
          {children}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} DumbleBee. All rights reserved.
        </p>
      </div>
    </div>
  )
}
