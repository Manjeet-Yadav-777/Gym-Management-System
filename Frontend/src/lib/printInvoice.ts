import type { InvoiceBranding } from "@/features/auth/types";
import { getAccentHex, sanitizeLogoUrl } from "./brandingColors";
import { escapeHtml } from "./htmlEscape";

export function printInvoiceReceipt(params: {
  gymName: string;
  gymPhone?: string | null;
  invoiceNo: string;
  paidDate: string;
  memberName: string;
  memberPhone: string;
  planName: string;
  notes: string | null;
  mode: string;
  amountInr: number;
  totalFeeInr: number;
  totalPaidInr: number;
  balanceDue: number;
  branding?: InvoiceBranding;
}) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  const branding = params.branding;
  const accentHex = getAccentHex(branding?.accentColor);
  const logoUrl = sanitizeLogoUrl(branding?.logoDataUrl);
  const heading = escapeHtml(branding?.heading || "Official Payment Receipt");
  const address = escapeHtml(branding?.address || "");
  const gstin = escapeHtml(branding?.gstin || "");
  const gymPhone = escapeHtml(params.gymPhone || "");
  const terms = escapeHtml(
    branding?.terms ??
      "Fees once paid are non-refundable. Thank you for training with us!"
  );
  const signatory = escapeHtml(branding?.signatory || "Authorized Signatory");
  const showPaidStamp = branding?.showPaidStamp ?? true;

  const formattedAmount = `₹${params.amountInr.toLocaleString("en-IN")}`;
  const isPaidFull = params.balanceDue <= 0;
  const balanceText = isPaidFull
    ? "Fully Paid"
    : `₹${params.balanceDue.toLocaleString("en-IN")} Pending`;
  const stampLabel = isPaidFull ? "PAID" : "PARTIAL";

  const gym = escapeHtml(params.gymName);
  const inv = escapeHtml(params.invoiceNo);
  const date = escapeHtml(params.paidDate);
  const member = escapeHtml(params.memberName);
  const phone = escapeHtml(params.memberPhone);
  const plan = escapeHtml(params.planName);
  const notes = escapeHtml(params.notes);
  const mode = escapeHtml(params.mode);

  doc.open();
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${inv} - ${gym}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { padding: 48px; background: #ffffff; color: #0f172a; }
    .sheet { max-width: 680px; margin: 0 auto; border-top: 3px solid ${accentHex}; padding-top: 28px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; padding-bottom: 24px; border-bottom: 1px solid #e2e8f0; }
    .brand-wrap { display: flex; align-items: flex-start; gap: 14px; }
    .logo { width: 48px; height: 48px; border-radius: 10px; object-fit: contain; border: 1px solid #e2e8f0; padding: 3px; background: #fff; flex-shrink: 0; }
    .brand { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; color: #0f172a; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; line-height: 1.45; }
    .gst { font-size: 11px; font-weight: 600; color: #334155; margin-top: 3px; }
    .inv-meta { text-align: right; flex-shrink: 0; }
    .inv-tag { font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${accentHex}; }
    .inv-no { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14px; font-weight: 700; color: #0f172a; margin-top: 4px; }
    .inv-date { font-size: 11.5px; color: #64748b; margin-top: 2px; }
    .stamp { display: inline-block; margin-top: 8px; padding: 2px 9px; border: 1px solid ${accentHex}; border-radius: 999px; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; color: ${accentHex}; }
    .info-row { display: flex; justify-content: space-between; padding: 22px 0; border-bottom: 1px solid #e2e8f0; }
    .label { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; margin-bottom: 5px; }
    .name { font-size: 14px; font-weight: 600; color: #0f172a; }
    .text { font-size: 12.5px; color: #64748b; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th { text-align: left; font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; padding: 10px 0; border-bottom: 1px solid #e2e8f0; }
    td { padding: 14px 0; font-size: 13px; border-bottom: 1px solid #f1f5f9; }
    .sub-note { font-size: 11.5px; color: #64748b; margin-top: 3px; }
    .right { text-align: right; }
    .summary { display: flex; justify-content: flex-end; margin-top: 20px; }
    .summary-box { width: 260px; }
    .sum-row { display: flex; justify-content: space-between; font-size: 12.5px; padding: 5px 0; color: #64748b; }
    .sum-total { display: flex; justify-content: space-between; align-items: baseline; padding-top: 12px; margin-top: 8px; border-top: 1.5px solid #0f172a; }
    .sum-total-label { font-size: 12.5px; font-weight: 700; color: #0f172a; }
    .sum-total-val { font-size: 19px; font-weight: 800; color: ${accentHex}; }
    .terms { margin-top: 32px; font-size: 11px; color: #64748b; line-height: 1.5; }
    .footer { margin-top: 36px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-end; font-size: 11px; color: #94a3b8; }
    .sig { text-align: right; color: #475569; font-weight: 600; }
    .sig-line { width: 140px; border-top: 1px solid #cbd5e1; margin-bottom: 6px; margin-left: auto; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand-wrap">
        ${logoUrl ? `<img class="logo" src="${logoUrl}" alt="${gym}" />` : ""}
        <div>
          <div class="brand">${gym}</div>
          <div class="sub">${heading}</div>
          ${address || gymPhone ? `<div class="sub">${[address, gymPhone ? `Ph: ${gymPhone}` : ""].filter(Boolean).join(" • ")}</div>` : ""}
          ${gstin ? `<div class="gst">GSTIN: ${gstin}</div>` : ""}
        </div>
      </div>
      <div class="inv-meta">
        <div class="inv-tag">Receipt</div>
        <div class="inv-no">${inv}</div>
        <div class="inv-date">${date}</div>
        ${showPaidStamp ? `<div class="stamp">${stampLabel}</div>` : ""}
      </div>
    </div>

    <div class="info-row">
      <div>
        <div class="label">Billed To</div>
        <div class="name">${member}</div>
        <div class="text">${phone}</div>
      </div>
      <div style="text-align:right">
        <div class="label">Payment</div>
        <div class="name">${mode}</div>
        <div class="text">${balanceText}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th>Mode</th>
          <th class="right">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>${plan}</strong>
            ${notes ? `<div class="sub-note">${notes}</div>` : ""}
          </td>
          <td>${mode}</td>
          <td class="right"><strong>${formattedAmount}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="summary">
      <div class="summary-box">
        <div class="sum-row">
          <span>Total Plan Fee</span>
          <span>₹${params.totalFeeInr.toLocaleString("en-IN")}</span>
        </div>
        <div class="sum-row">
          <span>Total Paid</span>
          <span>₹${params.totalPaidInr.toLocaleString("en-IN")}</span>
        </div>
        <div class="sum-row">
          <span>Balance Due</span>
          <span>${isPaidFull ? "₹0" : `₹${params.balanceDue.toLocaleString("en-IN")}`}</span>
        </div>
        <div class="sum-total">
          <span class="sum-total-label">Paid (This Receipt)</span>
          <span class="sum-total-val">${formattedAmount}</span>
        </div>
      </div>
    </div>

    ${terms ? `<div class="terms"><strong>Note:</strong> ${terms}</div>` : ""}

    <div class="footer">
      <span>Powered by <strong style="color:#0f172a">DumbleBee</strong></span>
      <div class="sig">
        <div class="sig-line"></div>
        <span>${signatory}</span>
      </div>
    </div>
  </div>
</body>
</html>`);
  doc.close();

  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => document.body.removeChild(iframe), 1000);
  };
}
