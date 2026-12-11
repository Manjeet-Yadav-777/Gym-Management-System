import { escapeHtml } from "./htmlEscape"

export function printMemberIdCard(params: {
  gymName: string
  memberName: string
  memberPhone: string
  qrCode: string
  status: string
  validTill: string
  qrSvgMarkup: string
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

  const gym = escapeHtml(params.gymName)
  const name = escapeHtml(params.memberName)
  const phone = escapeHtml(params.memberPhone)
  const qr = escapeHtml(params.qrCode)
  const status = escapeHtml(params.status)
  const valid = escapeHtml(params.validTill)

  doc.open()
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${name} - ID Card</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { padding: 48px; background: #ffffff; display: flex; justify-content: center; }
    .id-card {
      width: 380px;
      border-radius: 14px;
      overflow: hidden;
      background: #060b0d;
      color: #f1f5f4;
      border: 1px solid #1e293b;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.2);
    }
    .accent-bar { height: 5px; background: linear-gradient(90deg, #10b981, #06b6d4); }
    .body { padding: 20px; }
    .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .gym { font-size: 15px; font-weight: 800; letter-spacing: -0.02em; }
    .pass-badge { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #34d399; border: 1px solid rgba(16,185,129,0.35); background: rgba(16,185,129,0.12); padding: 3px 8px; border-radius: 999px; }
    .main { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .info { flex: 1; min-width: 0; }
    .name { font-size: 18px; font-weight: 700; color: #ffffff; margin-bottom: 4px; }
    .phone { font-size: 12px; color: #94a3b8; margin-bottom: 10px; }
    .status { display: inline-block; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: rgba(16,185,129,0.15); color: #34d399; border: 1px solid rgba(16,185,129,0.3); }
    .qr-box { background: #ffffff; padding: 8px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
    .qr-box svg { width: 84px; height: 84px; display: block; }
    .footer { margin-top: 18px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #e2e8f0; font-weight: 600; }
  </style>
</head>
<body>
  <div class="id-card">
    <div class="accent-bar"></div>
    <div class="body">
      <div class="top">
        <div class="gym">${gym}</div>
        <span class="pass-badge">Member Pass</span>
      </div>
      <div class="main">
        <div class="info">
          <div class="name">${name}</div>
          <div class="phone">${phone}</div>
          <span class="status">${status}</span>
        </div>
        <div class="qr-box">${params.qrSvgMarkup}</div>
      </div>
      <div class="footer">
        <span>ID: <span class="mono">${qr}</span></span>
        <span>Valid Till: <span class="mono">${valid}</span></span>
      </div>
      <div style="margin-top:10px;font-size:10px;color:#64748b;text-align:left">
        Powered by <strong style="color:#94a3b8">DumbleBee</strong>
      </div>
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
