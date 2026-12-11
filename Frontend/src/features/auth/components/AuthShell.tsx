import type { ReactNode } from "react"
import { Dumbbell } from "lucide-react"

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4">
      <div className="pointer-events-none absolute -top-32 left-1/2 size-[28rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 text-zinc-950 shadow-sm">
            <Dumbbell className="size-4" />
          </div>
          <span className="text-lg font-bold tracking-tight">DumbleBee</span>
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
          {children}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} DumbleBee. All rights reserved.
        </p>
      </div>
    </div>
  )
}
