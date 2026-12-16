import { useState } from "react";
import { Dumbbell, FileText, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import type { Expense } from "@/features/expenses/types";
import { printSalarySlip } from "@/lib/printSalarySlip";

export function SalarySlipDialog({ payout }: { payout: Expense }) {
  const [open, setOpen] = useState(false);
  const { data: me } = useCurrentUser();
  const gymName = me?.tenant?.name ?? "DumbleBee";
  const slipNo = `SAL-${payout.id.slice(-6).toUpperCase()}`;

  const paidDateObj = new Date(payout.paidAt);
  const paidDate = paidDateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const salaryMonth = paidDateObj.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="xs" className="gap-1">
            <FileText className="size-3" />
            Salary Slip
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>Salary Slip</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 rounded-md border bg-background p-5 text-sm">
          <div className="flex items-start justify-between border-b pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-md bg-primary/15 text-primary">
                <Dumbbell className="size-4" />
              </div>
              <div>
                <p className="font-bold tracking-tight">{gymName}</p>
                <p className="text-xs text-muted-foreground">
                  Official Salary Slip
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs font-semibold">{slipNo}</p>
              <p className="text-xs text-muted-foreground">{paidDate}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-muted-foreground">Paid To</p>
              <p className="mt-0.5 font-medium text-foreground">
                {payout.title}
              </p>
              <p className="text-muted-foreground">
                Salary Month: {salaryMonth}
              </p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground">Payment Mode</p>
              <Badge variant="outline" className="mt-1">
                {payout.mode}
              </Badge>
            </div>
          </div>

          <div className="rounded-md border bg-muted/20 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                Salary Payout ({salaryMonth})
                {payout.notes ? ` — ${payout.notes}` : ""}
              </span>
              <span className="font-semibold">
                ₹{payout.amountInr.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-3">
            <span className="text-xs font-medium">Net Salary Paid</span>
            <span className="text-lg font-bold text-primary">
              ₹{payout.amountInr.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="text-left text-[11px] text-muted-foreground">
            Powered by{" "}
            <span className="font-semibold text-foreground">DumbleBee</span>
          </p>
        </div>

        <div className="flex justify-end">
          <Button
            onClick={() =>
              printSalarySlip({
                gymName,
                slipNo,
                paidDate,
                salaryMonth,
                staffTitle: payout.title,
                mode: payout.mode,
                amountInr: payout.amountInr,
                notes: payout.notes,
                branding: me?.tenant?.invoiceBranding,
              })
            }
            className="gap-2"
          >
            <Printer className="size-4" />
            Print / Save PDF
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
