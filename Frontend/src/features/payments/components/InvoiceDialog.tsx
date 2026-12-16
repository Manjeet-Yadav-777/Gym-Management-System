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
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import { getAccentHex, sanitizeLogoUrl } from "@/lib/brandingColors";
import { printInvoiceReceipt } from "@/lib/printInvoice";
import { getInvoiceWhatsAppUrl } from "@/lib/whatsapp";
import type { PaymentRecord } from "../types";

export function InvoiceDialog({ payment }: { payment: PaymentRecord }) {
  const [open, setOpen] = useState(false);
  const { data: me } = useCurrentUser();
  const gymName = me?.tenant?.name ?? "DumbleBee";
  const branding = me?.tenant?.invoiceBranding;
  const accentHex = getAccentHex(branding?.accentColor);
  const logoUrl = sanitizeLogoUrl(branding?.logoDataUrl);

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
          <DialogTitle>Payment Receipt</DialogTitle>
        </DialogHeader>

        <div
          id="printable-invoice"
          className="space-y-4 rounded-lg border border-t-[3px] bg-white p-5 text-sm text-slate-900 shadow-xs"
          style={{ borderTopColor: accentHex }}
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex items-start gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={gymName}
                  className="size-10 shrink-0 rounded-md border bg-white object-contain p-0.5"
                />
              ) : (
                <div
                  className="flex size-9 shrink-0 items-center justify-center rounded-md text-white"
                  style={{ backgroundColor: accentHex }}
                >
                  <Dumbbell className="size-4" />
                </div>
              )}
              <div>
                <p className="font-bold tracking-tight text-slate-900">
                  {gymName}
                </p>
                <p className="text-xs text-slate-500">
                  {branding?.heading || "Official Payment Receipt"}
                </p>
                {(branding?.address || me?.tenant?.phone) && (
                  <p className="text-[11px] text-slate-500">
                    {[
                      branding?.address,
                      me?.tenant?.phone ? `Ph: ${me.tenant.phone}` : "",
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                )}
                {branding?.gstin && (
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-700">
                    GSTIN: {branding.gstin}
                  </p>
                )}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p
                className="text-[10px] font-bold tracking-wider uppercase"
                style={{ color: accentHex }}
              >
                Receipt
              </p>
              <p className="font-mono text-xs font-bold text-slate-900">
                {payment.invoiceNo}
              </p>
              <p className="text-[11px] text-slate-500">{paidDate}</p>
              {(branding?.showPaidStamp ?? true) && (
                <span
                  className="mt-1 inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase"
                  style={{ borderColor: accentHex, color: accentHex }}
                >
                  {payment.balanceDue <= 0 ? "PAID" : "PARTIAL"}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-4 text-xs">
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase">
                Billed To
              </p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {payment.memberName}
              </p>
              <p className="text-slate-500">{payment.memberPhone}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold text-slate-400 uppercase">
                Payment
              </p>
              <Badge
                variant="outline"
                className="mt-1 border-slate-300 text-slate-700"
              >
                {payment.mode}
              </Badge>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                {payment.planName}
                {payment.notes ? ` — ${payment.notes}` : ""}
              </span>
              <span className="font-bold text-slate-900">
                ₹{payment.amountInr.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-slate-200 pt-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Plan Fee</span>
              <span>₹{payment.totalFeeInr.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Paid</span>
              <span>₹{payment.totalPaidInr.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Balance Due</span>
              <span>
                {payment.balanceDue > 0
                  ? `₹${payment.balanceDue.toLocaleString("en-IN")}`
                  : "₹0 (Fully Paid)"}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-900 pt-2">
              <span className="text-xs font-bold text-slate-900">
                Paid (This Receipt)
              </span>
              <span
                className="text-lg font-extrabold"
                style={{ color: accentHex }}
              >
                ₹{payment.amountInr.toLocaleString("en-IN")}
              </span>
            </div>
            {branding?.terms && (
              <p className="pt-2 text-[11px] text-slate-500">
                <strong className="text-slate-700">Note:</strong>{" "}
                {branding.terms}
              </p>
            )}
            <div className="flex items-end justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-400">
              <span>
                Powered by{" "}
                <span className="font-semibold text-slate-900">DumbleBee</span>
              </span>
              <span className="font-semibold text-slate-600">
                {branding?.signatory || "Authorized Signatory"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <a
            href={getInvoiceWhatsAppUrl({
              phone: payment.memberPhone,
              memberName: payment.memberName,
              gymName,
              invoiceNo: payment.invoiceNo,
              amountInr: payment.amountInr,
              mode: payment.mode,
              planName: payment.planName,
              totalFeeInr: payment.totalFeeInr,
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
          <Button
            onClick={() =>
              printInvoiceReceipt({
                gymName,
                gymPhone: me?.tenant?.phone,
                invoiceNo: payment.invoiceNo,
                paidDate,
                memberName: payment.memberName,
                memberPhone: payment.memberPhone,
                planName: payment.planName,
                notes: payment.notes,
                mode: payment.mode,
                amountInr: payment.amountInr,
                totalFeeInr: payment.totalFeeInr,
                totalPaidInr: payment.totalPaidInr,
                balanceDue: payment.balanceDue,
                branding,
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
