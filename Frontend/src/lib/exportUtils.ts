export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const escape = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const csvContent = [
    headers.map(escape).join(","),
    ...rows.map((row) => row.map(escape).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printProfitLossReport(params: {
  gymName: string;
  periodLabel: string;
  revenue: number;
  salaries: number;
  otherExpenses: number;
  netProfit: number;
  revenueByMode: { UPI: number; CASH: number; CARD: number };
  expenseByCategory: {
    SALARY: number;
    RENT: number;
    UTILITIES: number;
    MAINTENANCE: number;
    OTHER: number;
  };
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

  const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  doc.open();
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Profit & Loss - ${params.gymName}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { padding: 48px; background: #ffffff; color: #0f172a; }
    .report { max-width: 700px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 20px; border-bottom: 2px solid #0f172a; }
    .brand { font-size: 22px; font-weight: 800; }
    .sub { font-size: 12px; color: #64748b; margin-top: 2px; }
    .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 24px 0; }
    .card { border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; }
    .label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 600; }
    .val { font-size: 16px; font-weight: 700; margin-top: 4px; }
    .profit { color: ${params.netProfit >= 0 ? "#059669" : "#dc2626"}; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; color: #64748b; padding: 8px 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
    td { padding: 10px; font-size: 13px; border-bottom: 1px solid #e2e8f0; }
    .right { text-align: right; font-weight: 600; }
    .footer { margin-top: 40px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="report">
    <div class="header">
      <div>
        <div class="brand">${params.gymName}</div>
        <div class="sub">Profit & Loss Statement (${params.periodLabel})</div>
      </div>
      <div class="sub">Generated: ${new Date().toLocaleDateString("en-IN")}</div>
    </div>

    <div class="cards">
      <div class="card"><div class="label">Revenue</div><div class="val">${fmt(params.revenue)}</div></div>
      <div class="card"><div class="label">Salaries</div><div class="val">${fmt(params.salaries)}</div></div>
      <div class="card"><div class="label">Other Exp.</div><div class="val">${fmt(params.otherExpenses)}</div></div>
      <div class="card"><div class="label">Net Profit</div><div class="val profit">${fmt(params.netProfit)}</div></div>
    </div>

    <table>
      <thead><tr><th>This Month Revenue by Mode</th><th class="right">Amount</th></tr></thead>
      <tbody>
        <tr><td>UPI</td><td class="right">${fmt(params.revenueByMode.UPI)}</td></tr>
        <tr><td>Cash</td><td class="right">${fmt(params.revenueByMode.CASH)}</td></tr>
        <tr><td>Card</td><td class="right">${fmt(params.revenueByMode.CARD)}</td></tr>
      </tbody>
    </table>

    <table>
      <thead><tr><th>This Month Expenses by Category</th><th class="right">Amount</th></tr></thead>
      <tbody>
        <tr><td>Staff Salaries</td><td class="right">${fmt(params.expenseByCategory.SALARY)}</td></tr>
        <tr><td>Rent</td><td class="right">${fmt(params.expenseByCategory.RENT)}</td></tr>
        <tr><td>Utilities</td><td class="right">${fmt(params.expenseByCategory.UTILITIES)}</td></tr>
        <tr><td>Maintenance</td><td class="right">${fmt(params.expenseByCategory.MAINTENANCE)}</td></tr>
        <tr><td>Other</td><td class="right">${fmt(params.expenseByCategory.OTHER)}</td></tr>
      </tbody>
    </table>

    <div class="footer">
      <span>${params.gymName} • Financial Statement</span>
      <span>Generated electronically</span>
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
