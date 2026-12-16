import type { InvoiceBranding } from "@/features/auth/types";
import { getAccentHex, sanitizeLogoUrl } from "./brandingColors";
import { escapeHtml } from "./htmlEscape";

export function printSalarySlip(params: {
  gymName: string;
  slipNo: string;
  paidDate: string;
  salaryMonth: string;
  staffTitle: string;
  mode: string;
  amountInr: number;
  notes: string | null;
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

  const accentHex = getAccentHex(params.branding?.accentColor);
  const logoUrl = sanitizeLogoUrl(params.branding?.logoDataUrl);
  const address = escapeHtml(params.branding?.address || "");
  const signatory = escapeHtml(
    params.branding?.signatory || "Authorized Signatory"
  );
  const formattedAmount = `₹${params.amountInr.toLocaleString("en-IN")}`;

  const gym = escapeHtml(params.gymName);
  const slip = escapeHtml(params.slipNo);
  const date = escapeHtml(params.paidDate);
  const month = escapeHtml(params.salaryMonth);
  const title = escapeHtml(params.staffTitle);
  const mode = escapeHtml(params.mode);
  const notes = escapeHtml(params.notes);

  doc.open();
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${slip} - ${gym}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { padding: 48px; background: #ffffff; color: #0f172a; }
    .slip { max-width: 700px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 24px; border-bottom: 3px solid ${accentHex}; }
    .brand-wrap { display: flex; align-items: flex-start; gap: 12px; }
    .logo { width: 46px; height: 46px; border-radius: 8px; object-fit: contain; border: 1px solid #e2e8f0; padding: 2px; background: #fff; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .meta { text-align: right; }
    .tag { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${accentHex}; }
    .slip-no { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 700; margin-top: 4px; }
    .grid { display: flex; justify-content: space-between; padding: 24px 0; border-bottom: 1px solid #e2e8f0; }
    .label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 6px; }
    .name { font-size: 15px; font-weight: 700; }
    .text { font-size: 13px; color: #475569; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th { text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; padding: 10px 12px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
    td { padding: 14px 12px; font-size: 13px; border-bottom: 1px solid #e2e8f0; }
    .right { text-align: right; }
    .summary { display: flex; justify-content: flex-end; margin-top: 24px; }
    .summary-box { width: 260px; }
    .sum-total { display: flex; justify-content: space-between; align-items: baseline; padding-top: 12px; border-top: 2px solid #0f172a; }
    .sum-total-label { font-size: 13px; font-weight: 700; }
    .sum-total-val { font-size: 20px; font-weight: 800; color: #059669; }
    .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="slip">
    <div class="header">
      <div class="brand-wrap">
        ${logoUrl ? `<img class="logo" src="${logoUrl}" alt="${gym}" />` : ""}
        <div>
          <div class="brand">${gym}</div>
          <div class="sub">Official Salary Slip</div>
          ${address ? `<div class="sub">${address}</div>` : ""}
        </div>
      </div>
      <div class="meta">
        <div class="tag">Salary Slip</div>
        <div class="slip-no">${slip}</div>
        <div class="sub">Paid On: ${date}</div>
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="label">Paid To</div>
        <div class="name">${title}</div>
        <div class="text">Salary Month: ${month}</div>
      </div>
      <div style="text-align:right">
        <div class="label">Payment Mode</div>
        <div class="name">${mode}</div>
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
            <strong>Monthly Salary Payout (${month})</strong>
            ${notes ? `<div class="sub">${notes}</div>` : ""}
          </td>
          <td>${mode}</td>
          <td class="right"><strong>${formattedAmount}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="summary">
      <div class="summary-box">
        <div class="sum-total">
          <span class="sum-total-label">Net Salary Paid</span>
          <span class="sum-total-val">${formattedAmount}</span>
        </div>
      </div>
    </div>

    <div class="footer">
      <span>Powered by <strong style="color:#0f172a">DumbleBee</strong></span>
      <span>${gym} • ${signatory}</span>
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
