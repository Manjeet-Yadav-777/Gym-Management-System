import type { InvoiceBranding } from "@/features/auth/types";
import { getAccentHex, sanitizeLogoUrl } from "./brandingColors";
import { escapeHtml } from "./htmlEscape";

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
}

export function printMemberIdCard(params: {
  gymName: string;
  memberName: string;
  memberPhone: string;
  qrCode: string;
  status: string;
  validTill: string;
  qrSvgMarkup: string;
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
  const gym = escapeHtml(params.gymName);
  const name = escapeHtml(params.memberName);
  const initials = escapeHtml(getInitials(params.memberName));
  const phone = escapeHtml(params.memberPhone);
  const qr = escapeHtml(params.qrCode);
  const status = escapeHtml(params.status);
  const valid = escapeHtml(params.validTill);
  const isActive = params.status === "ACTIVE";

  doc.open();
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
      width: 390px;
      border-radius: 18px;
      overflow: hidden;
      background: linear-gradient(135deg, #0b1416 0%, #080f11 55%, #05090a 100%);
      color: #f1f5f4;
      border: 1px solid rgba(16,185,129,0.28);
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25);
    }
    .accent-bar { height: 6px; background: linear-gradient(90deg, ${accentHex}, #22d3ee, #fbbf24); }
    .body { padding: 22px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .gym-wrap { display: flex; align-items: center; gap: 10px; }
    .gym-logo { width: 32px; height: 32px; border-radius: 6px; object-fit: contain; background: #fff; padding: 2px; }
    .gym { font-size: 16px; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
    .sub-tag { font-size: 10px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: ${accentHex}; margin-top: 2px; }
    .status { font-size: 10px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: ${isActive ? "rgba(16,185,129,0.15)" : "rgba(244,63,94,0.15)"}; color: ${isActive ? "#34d399" : "#fb7185"}; border: 1px solid ${isActive ? "rgba(16,185,129,0.35)" : "rgba(244,63,94,0.35)"}; }
    .main { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 18px; }
    .profile { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; }
    .avatar { width: 46px; height: 46px; border-radius: 12px; background: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.3); color: #6ee7b7; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 15px; flex-shrink: 0; }
    .name { font-size: 17px; font-weight: 700; color: #ffffff; margin-bottom: 3px; }
    .phone { font-size: 12px; color: #94a3b8; }
    .qr-box { background: #ffffff; padding: 8px; border-radius: 12px; display: flex; align-items: center; justify-content: center; border: 2px solid rgba(16,185,129,0.22); }
    .qr-box svg { width: 78px; height: 78px; display: block; }
    .meta-strip { display: flex; justify-content: space-between; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 10px 14px; }
    .meta-label { font-size: 9px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #94a3b8; }
    .meta-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; font-weight: 700; color: #f1f5f9; margin-top: 2px; }
    .meta-val-green { color: #6ee7b7; }
    .powered { margin-top: 14px; font-size: 10px; color: #64748b; text-align: left; }
    .powered strong { color: #cbd5e1; }
  </style>
</head>
<body>
  <div class="id-card">
    <div class="accent-bar"></div>
    <div class="body">
      <div class="top">
        <div class="gym-wrap">
          ${logoUrl ? `<img class="gym-logo" src="${logoUrl}" alt="${gym}" />` : ""}
          <div>
            <div class="gym">${gym}</div>
            <div class="sub-tag">Official Member Pass</div>
          </div>
        </div>
        <span class="status">${status}</span>
      </div>
      <div class="main">
        <div class="profile">
          <div class="avatar">${initials}</div>
          <div>
            <div class="name">${name}</div>
            <div class="phone">${phone}</div>
          </div>
        </div>
        <div class="qr-box">${params.qrSvgMarkup}</div>
      </div>
      <div class="meta-strip">
        <div>
          <div class="meta-label">Member ID</div>
          <div class="meta-val">${qr}</div>
        </div>
        <div style="text-align:right">
          <div class="meta-label">Valid Till</div>
          <div class="meta-val meta-val-green">${valid}</div>
        </div>
      </div>
      <div class="powered">
        Powered by <strong>DumbleBee</strong>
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
