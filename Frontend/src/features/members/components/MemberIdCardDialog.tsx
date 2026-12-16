import { useRef, useState } from "react";
import { IdCard, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { DumbleBeeLogo } from "@/components/shared/DumbleBeeLogo";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import { printMemberIdCard } from "@/lib/printIdCard";
import type { Member } from "../types";

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
}

export function MemberIdCardDialog({ member }: { member: Member }) {
  const [open, setOpen] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);
  const { data: me } = useCurrentUser();
  const gymName = me?.tenant?.name ?? "DumbleBee";
  const qrCode = member.qrCode ?? member.id.slice(0, 10).toUpperCase();

  const validTill = member.expiryDate
    ? new Date(member.expiryDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "No Expiry";

  const handlePrint = () => {
    const svgMarkup = qrRef.current?.innerHTML ?? "";
    printMemberIdCard({
      gymName,
      memberName: member.fullName,
      memberPhone: member.phone,
      qrCode,
      status: member.status,
      validTill,
      qrSvgMarkup: svgMarkup,
      branding: me?.tenant?.invoiceBranding,
    });
  };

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

        <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-[#0b1416] via-[#080f11] to-[#05090a] text-zinc-100 shadow-2xl">
          <div className="pointer-events-none absolute -top-20 -right-20 size-48 rounded-full bg-emerald-500/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 size-44 rounded-full bg-cyan-500/10 blur-2xl" />
          <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400" />

          <div className="relative space-y-5 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <DumbleBeeLogo className="size-8 shrink-0" />
                <div>
                  <p className="text-sm font-bold tracking-tight text-white">
                    {gymName}
                  </p>
                  <p className="text-[10px] font-medium tracking-wider text-emerald-400/90 uppercase">
                    Official Member Pass
                  </p>
                </div>
              </div>
              <StatusBadge status={member.status} />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-base font-bold text-emerald-300">
                  {getInitials(member.fullName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-bold tracking-tight text-white">
                    {member.fullName}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">{member.phone}</p>
                </div>
              </div>

              <div
                ref={qrRef}
                className="shrink-0 rounded-xl bg-white p-2 shadow-md ring-2 ring-emerald-500/20"
              >
                <QRCodeSVG value={qrCode} size={78} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs">
              <div>
                <p className="text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
                  Member ID
                </p>
                <p className="mt-0.5 font-mono font-semibold text-zinc-100">
                  {qrCode}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
                  Valid Till
                </p>
                <p className="mt-0.5 font-mono font-semibold text-emerald-300">
                  {validTill}
                </p>
              </div>
            </div>

            <p className="text-left text-[10px] text-zinc-500">
              Powered by{" "}
              <span className="font-semibold text-zinc-300">DumbleBee</span>
            </p>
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
  );
}
