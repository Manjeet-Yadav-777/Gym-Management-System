export function getRenewalWhatsAppUrl(
  phone: string,
  memberName: string,
  expiryDate: string | null,
  dueAmount?: number
): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const dateLabel = expiryDate
    ? new Date(expiryDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      })
    : "soon";

  const text =
    dueAmount && dueAmount > 0
      ? `Hi ${memberName}, your gym fee installment of ₹${dueAmount.toLocaleString("en-IN")} is pending (due ${dateLabel}). Please clear it at your earliest convenience!`
      : `Hi ${memberName}, your gym membership is expiring on ${dateLabel}. Please renew to continue uninterrupted workouts!`;

  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function getInvoiceWhatsAppUrl(params: {
  phone: string;
  memberName: string;
  gymName: string;
  invoiceNo: string;
  amountInr: number;
  mode: string;
  planName: string;
  totalFeeInr: number;
  totalPaidInr: number;
  balanceDue: number;
}): string {
  const digits = params.phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const lines = [
    `*${params.gymName} — Payment Receipt*`,
    `Invoice: ${params.invoiceNo}`,
    `Member: ${params.memberName}`,
    `Plan: ${params.planName}`,
    `Total Fee: ₹${params.totalFeeInr.toLocaleString("en-IN")}`,
    `Paid Now: ₹${params.amountInr.toLocaleString("en-IN")} (${params.mode})`,
    `Total Paid: ₹${params.totalPaidInr.toLocaleString("en-IN")}`,
    params.balanceDue > 0
      ? `Remaining Due: ₹${params.balanceDue.toLocaleString("en-IN")}`
      : `Status: Fully Paid`,
    `Thank you!`,
  ];
  return `https://wa.me/${normalized}?text=${encodeURIComponent(lines.join("\n"))}`;
}
