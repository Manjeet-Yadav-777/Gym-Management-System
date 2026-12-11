import { escapeHtml } from "./htmlEscape"

export function printInvoiceReceipt(params: {
  gymName: string
  invoiceNo: string
  paidDate: string
  memberName: string
  memberPhone: string
  planName: string
  notes: string | null
  mode: string
  amountInr: number
  totalFeeInr: number
  totalPaidInr: number
  balanceDue: number
}) {
  const iframe = document.createElement("iframe")
  iframe.style.position = "fixed"
  iframe.style.right = "0"
  iframe.style.bottom = "0"
  iframe.style.width = "0"
  iframe.style.height = "0"
  iframe.style.border = "0"
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) return

  const formattedAmount = `₹${params.amountInr.toLocaleString("en-IN")}`
  const isPaidFull = params.balanceDue <= 0
  const balanceText = isPaidFull
    ? "Fully Paid"
    : `₹${params.balanceDue.toLocaleString("en-IN")} Pending`

  const gym = escapeHtml(params.gymName)
  const inv = escapeHtml(params.invoiceNo)
  const date = escapeHtml(params.paidDate)
  const member = escapeHtml(params.memberName)
  const phone = escapeHtml(params.memberPhone)
  const plan = escapeHtml(params.planName)
  const notes = escapeHtml(params.notes)
  const mode = escapeHtml(params.mode)

  doc.open()
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${inv} - ${gym}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { padding: 48px; background: #ffffff; color: #0f172a; }
    .invoice { max-width: 700px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 24px; border-bottom: 2px solid #0f172a; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .inv-meta { text-align: right; }
    .inv-tag { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #059669; }
    .inv-no { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 700; margin-top: 4px; }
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
    .sum-row { display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; color: #475569; }
    .sum-total { display: flex; justify-content: space-between; align-items: baseline; padding-top: 12px; margin-top: 8px; border-top: 2px solid #0f172a; }
    .sum-total-label { font-size: 13px; font-weight: 700; }
    .sum-total-val { font-size: 20px; font-weight: 800; color: #059669; }
    .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div>
        <div class="brand">${gym}</div>
        <div class="sub">Official Payment Receipt</div>
      </div>
      <div class="inv-meta">
        <div class="inv-tag">Receipt</div>
        <div class="inv-no">${inv}</div>
        <div class="sub">Date: ${date}</div>
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="label">Billed To</div>
        <div class="name">${member}</div>
        <div class="text">${phone}</div>
      </div>
      <div style="text-align:right">
        <div class="label">Payment Details</div>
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
            ${notes ? `<div class="sub">${notes}</div>` : ""}
          </td>
          <td>${mode}</td>
          <td class="right"><strong>${formattedAmount}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="summary">
      <div class="summary-box">
        <div class="sum-row">
          <span>Total Fee</span>
          <span>₹${params.totalFeeInr.toLocaleString("en-IN")}</span>
        </div>
        <div class="sum-row">
          <span>Total Paid</span>
          <span>₹${params.totalPaidInr.toLocaleString("en-IN")}</span>
        </div>
        <div class="sum-row">
          <span>Remaining Balance</span>
          <span>${isPaidFull ? "₹0" : `₹${params.balanceDue.toLocaleString("en-IN")}`}</span>
        </div>
        <div class="sum-total">
          <span class="sum-total-label">Paid (This Receipt)</span>
          <span class="sum-total-val">${formattedAmount}</span>
        </div>
      </div>
    </div>

    <div class="footer">
      <span>Powered by <strong style="color:#0f172a">DumbleBee</strong></span>
      <span>Thank you for training with ${gym} • No signature required</span>
    </div>
  </div>
</body>
</html>`)
  doc.close()

  iframe.onload = () => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => document.body.removeChild(iframe), 1000)
  }
}
