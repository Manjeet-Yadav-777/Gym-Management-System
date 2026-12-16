import { useState } from "react";
import { Dumbbell, FileText, Printer } from "lucide-react";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { printInvoiceReceipt } from "@/lib/printInvoice";
import { getInvoiceWhatsAppUrl } from "@/lib/whatsapp";
import type { SaasPaymentRecord } from "../types";

export function SaasInvoiceDialog({ payment }: { payment: SaasPaymentRecord }) {
  const [open, setOpen] = useState(false);
  const platformName = "DumbleBee";

  const paidDate = new Date(payment.paidAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="xs" className="gap-1">
            <FileText className="size-3" />
            Invoice
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader className="border-b pb-4">
          <DialogTitle>SaaS Payment Receipt</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 rounded-md border bg-background p-5 text-sm">
          <div className="flex items-start justify-between border-b pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-md bg-primary/15 text-primary">
                <Dumbbell className="size-4" />
              </div>
              <div>
                <p className="font-bold tracking-tight">{platformName}</p>
                <p className="text-xs text-muted-foreground">
                  SaaS Subscription Receipt
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs font-semibold">
                {payment.invoiceNo}
              </p>
              <p className="text-xs text-muted-foreground">{paidDate}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-muted-foreground">Billed To</p>
              <p className="mt-0.5 font-medium text-foreground">
                {payment.gymName}
              </p>
              <p className="text-muted-foreground">
                Owner: {payment.ownerName}
              </p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground">Payment Mode</p>
              <Badge variant="outline" className="mt-1">
                {payment.mode}
              </Badge>
            </div>
          </div>

          <div className="rounded-md border bg-muted/20 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {payment.planName}
                {payment.notes ? ` — ${payment.notes}` : ""}
              </span>
              <span className="font-semibold">
                ₹{payment.amountInr.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 border-t pt-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Billed</span>
              <span>₹{payment.totalBilledInr.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Paid</span>
              <span>₹{payment.totalPaidInr.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Remaining Balance</span>
              <span>
                {payment.balanceDue > 0
                  ? `₹${payment.balanceDue.toLocaleString("en-IN")}`
                  : "₹0 (Fully Paid)"}
              </span>
            </div>
            <div className="flex items-center justify-between border-t pt-2">
              <span className="text-xs font-medium">Paid (This Receipt)</span>
              <span className="text-lg font-bold text-primary">
                ₹{payment.amountInr.toLocaleString("en-IN")}
              </span>
            </div>
            <p className="pt-2 text-left text-[11px] text-muted-foreground">
              Powered by{" "}
              <span className="font-semibold text-foreground">DumbleBee</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {payment.gymPhone && (
            <a
              href={getInvoiceWhatsAppUrl({
                phone: payment.gymPhone,
                memberName: payment.gymName,
                gymName: platformName,
                invoiceNo: payment.invoiceNo,
                amountInr: payment.amountInr,
                mode: payment.mode,
                planName: payment.planName,
                totalFeeInr: payment.totalBilledInr,
                totalPaidInr: payment.totalPaidInr,
                balanceDue: payment.balanceDue,
              })}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="outline" className="w-full gap-2 sm:w-auto">
                <WhatsAppIcon className="size-4 text-[#25D366]" />
                Share on WhatsApp
              </Button>
            </a>
          )}
          <Button
            onClick={() =>
              printInvoiceReceipt({
                gymName: platformName,
                invoiceNo: payment.invoiceNo,
                paidDate,
                memberName: `${payment.gymName} (${payment.ownerName})`,
                memberPhone: payment.gymPhone || "—",
                planName: payment.planName,
                notes: payment.notes,
                mode: payment.mode,
                amountInr: payment.amountInr,
                totalFeeInr: payment.totalBilledInr,
                totalPaidInr: payment.totalPaidInr,
                balanceDue: payment.balanceDue,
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
