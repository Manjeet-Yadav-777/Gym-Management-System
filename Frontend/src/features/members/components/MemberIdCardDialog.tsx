import { useRef, useState } from "react"
import { Dumbbell, IdCard, Printer } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useCurrentUser } from "@/features/auth/hooks/useAuth"
import { printMemberIdCard } from "@/lib/printIdCard"
import type { Member } from "../types"

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("")
}

export function MemberIdCardDialog({ member }: { member: Member }) {
  const [open, setOpen] = useState(false)
  const qrRef = useRef<HTMLDivElement>(null)
  const { data: me } = useCurrentUser()
  const gymName = me?.tenant?.name ?? "DumbleBee"
  const qrCode = member.qrCode ?? member.id.slice(0, 10).toUpperCase()

  const validTill = member.expiryDate
    ? new Date(member.expiryDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "No Expiry"

  const handlePrint = () => {
    const svgMarkup = qrRef.current?.innerHTML ?? ""
    printMemberIdCard({
      gymName,
      memberName: member.fullName,
      memberPhone: member.phone,
      qrCode,
      status: member.status,
      validTill,
      qrSvgMarkup: svgMarkup,
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            title="View Digital ID Card"
            className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2 py-0.5 font-mono text-xs transition-colors hover:border-primary/50 hover:bg-primary/10"
          >
            <IdCard className="size-3.5 text-primary" />
            {qrCode}
          </button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Digital Member ID Card</DialogTitle>
        </DialogHeader>

        <div className="mx-auto w-full max-w-sm overflow-hidden rounded-xl border border-white/10 bg-[#060b0d] text-zinc-100 shadow-lg">
          <div className="h-1.5 bg-gradient-to-r from-emerald-400 to-cyan-400" />
          <div className="space-y-5 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex size-7 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-cyan-400 text-zinc-950">
                  <Dumbbell className="size-3.5" />
                </div>
                <span className="text-sm font-bold tracking-tight text-white">
                  {gymName}
                </span>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
                Member Pass
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-sm font-bold text-emerald-400">
                    {getInitials(member.fullName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-white">
                      {member.fullName}
                    </p>
                    <p className="text-xs text-zinc-400">{member.phone}</p>
                  </div>
                </div>
                <StatusBadge status={member.status} />
              </div>

              <div
                ref={qrRef}
                className="shrink-0 rounded-lg bg-white p-2 shadow-xs"
              >
                <QRCodeSVG value={qrCode} size={82} />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-400">
              <span>
                ID: <strong className="font-mono text-zinc-200">{qrCode}</strong>
              </span>
              <span>
                Valid Till:{" "}
                <strong className="font-mono text-zinc-200">{validTill}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={handlePrint} className="gap-2">
            <Printer className="size-4" />
            Print / Save ID Card
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
