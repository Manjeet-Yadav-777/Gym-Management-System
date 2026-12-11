import { Badge } from "@/components/ui/badge"

const statusStyles: Record<string, string> = {
  ACTIVE:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  PAID:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  PARTIAL:
    "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  FROZEN:
    "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  EXPIRED:
    "border-destructive/30 bg-destructive/10 text-destructive",
  UNPAID:
    "border-destructive/30 bg-destructive/10 text-destructive",
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={statusStyles[status] ?? "border-border text-muted-foreground"}
    >
      {status}
    </Badge>
  )
}
