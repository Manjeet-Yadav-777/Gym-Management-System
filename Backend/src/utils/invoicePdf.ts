import PDFDocument from "pdfkit";
import type { InvoiceAccentColor, InvoiceBranding } from "./featureFlags.js";

const ACCENT_HEX: Record<InvoiceAccentColor, string> = {
  emerald: "#059669",
  amber: "#d97706",
  blue: "#2563eb",
  slate: "#0f172a",
  rose: "#e11d48",
};

function decodeLogoBuffer(logoDataUrl?: string): Buffer | null {
  if (!logoDataUrl) return null;
  const match = logoDataUrl.match(
    /^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) return null;
  try {
    return Buffer.from(match[2], "base64");
  } catch {
    return null;
  }
}

export async function generateBrandedInvoicePdfBuffer(params: {
  gymName: string;
  gymPhone?: string | null;
  invoiceNo: string;
  paidDate: string;
  memberName: string;
  memberPhone: string;
  planName: string;
  notes?: string | null;
  mode: string;
  amountInr: number;
  totalFeeInr: number;
  totalPaidInr: number;
  balanceDue: number;
  branding: InvoiceBranding;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const accent = ACCENT_HEX[params.branding.accentColor] || "#059669";
    const left = 48;
    const width = 595.28 - 96; // A4 width minus margins
    const rightX = left + width;
    const isPaidFull = params.balanceDue <= 0;
    const stampLabel = isPaidFull ? "PAID" : "PARTIAL";
    const balanceText = isPaidFull
      ? "Fully Paid"
      : `Rs. ${params.balanceDue.toLocaleString("en-IN")} Pending`;

    // Top 3pt accent bar
    doc.rect(left, 44, width, 3).fill(accent);

    let y = 62;
    const logoBuf = decodeLogoBuffer(params.branding.logoDataUrl);
    let textStartX = left;
    if (logoBuf) {
      try {
        doc.image(logoBuf, left, y, { fit: [44, 44] });
        textStartX = left + 56;
      } catch {
        textStartX = left;
      }
    }

    // Header Left
    doc
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(params.gymName, textStartX, y, { width: 280 });

    let headerLeftY = doc.y + 2;
    doc
      .fillColor("#64748b")
      .font("Helvetica")
      .fontSize(10)
      .text(
        params.branding.heading || "Official Payment Receipt",
        textStartX,
        headerLeftY,
        { width: 280 }
      );
    headerLeftY = doc.y + 2;

    const subMeta = [
      params.branding.address,
      params.gymPhone ? `Ph: ${params.gymPhone}` : "",
    ]
      .filter(Boolean)
      .join(" • ");

    if (subMeta) {
      doc
        .fillColor("#64748b")
        .font("Helvetica")
        .fontSize(9.5)
        .text(subMeta, textStartX, headerLeftY, { width: 280 });
      headerLeftY = doc.y + 2;
    }

    if (params.branding.gstin) {
      doc
        .fillColor("#334155")
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(`GSTIN: ${params.branding.gstin}`, textStartX, headerLeftY, {
          width: 280,
        });
      headerLeftY = doc.y + 2;
    }

    // Header Right
    doc
      .fillColor(accent)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("RECEIPT", rightX - 180, y, { width: 180, align: "right" });

    doc
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(params.invoiceNo, rightX - 180, y + 12, {
        width: 180,
        align: "right",
      });

    doc
      .fillColor("#64748b")
      .font("Helvetica")
      .fontSize(9.5)
      .text(params.paidDate, rightX - 180, y + 28, {
        width: 180,
        align: "right",
      });

    let headerRightY = y + 44;
    if (params.branding.showPaidStamp) {
      const pillW = 62;
      const pillX = rightX - pillW;
      doc
        .roundedRect(pillX, headerRightY, pillW, 16, 8)
        .lineWidth(1)
        .strokeColor(accent)
        .stroke();
      doc
        .fillColor(accent)
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text(stampLabel, pillX, headerRightY + 4, {
          width: pillW,
          align: "center",
        });
      headerRightY += 22;
    }

    y = Math.max(headerLeftY, headerRightY, y + 52) + 14;
    doc
      .moveTo(left, y)
      .lineTo(rightX, y)
      .lineWidth(0.75)
      .strokeColor("#e2e8f0")
      .stroke();

    // Billed To / Payment row
    y += 16;
    doc
      .fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("BILLED TO", left, y);
    doc
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(params.memberName, left, y + 13);
    doc
      .fillColor("#64748b")
      .font("Helvetica")
      .fontSize(10)
      .text(params.memberPhone, left, y + 28);

    doc
      .fillColor("#94a3b8")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("PAYMENT", rightX - 180, y, { width: 180, align: "right" });
    doc
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(params.mode, rightX - 180, y + 13, { width: 180, align: "right" });
    doc
      .fillColor("#64748b")
      .font("Helvetica")
      .fontSize(10)
      .text(balanceText, rightX - 180, y + 28, { width: 180, align: "right" });

    y += 54;
    doc
      .moveTo(left, y)
      .lineTo(rightX, y)
      .lineWidth(0.75)
      .strokeColor("#e2e8f0")
      .stroke();

    // Table Header
    y += 18;
    doc
      .fillColor("#64748b")
      .font("Helvetica-Bold")
      .fontSize(9)
      .text("DESCRIPTION", left, y);
    doc.text("MODE", left + 300, y, { width: 80 });
    doc.text("AMOUNT", rightX - 100, y, { width: 100, align: "right" });

    y += 16;
    doc
      .moveTo(left, y)
      .lineTo(rightX, y)
      .lineWidth(0.75)
      .strokeColor("#e2e8f0")
      .stroke();

    // Table Row
    y += 14;
    doc
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text(params.planName, left, y, { width: 280 });
    doc
      .fillColor("#475569")
      .font("Helvetica")
      .fontSize(10.5)
      .text(params.mode, left + 300, y, { width: 80 });
    doc
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text(
        `Rs. ${params.amountInr.toLocaleString("en-IN")}`,
        rightX - 100,
        y,
        {
          width: 100,
          align: "right",
        }
      );

    if (params.notes) {
      doc
        .fillColor("#64748b")
        .font("Helvetica")
        .fontSize(9.5)
        .text(params.notes, left, y + 16, { width: 280 });
      y = doc.y + 12;
    } else {
      y += 28;
    }

    doc
      .moveTo(left, y)
      .lineTo(rightX, y)
      .lineWidth(0.5)
      .strokeColor("#f1f5f9")
      .stroke();

    // Summary Box
    y += 18;
    const sumX = rightX - 240;
    const sumRow = (label: string, val: string) => {
      doc
        .fillColor("#64748b")
        .font("Helvetica")
        .fontSize(10)
        .text(label, sumX, y);
      doc.text(val, sumX, y, { width: 240, align: "right" });
      y += 18;
    };

    sumRow(
      "Total Plan Fee",
      `Rs. ${params.totalFeeInr.toLocaleString("en-IN")}`
    );
    sumRow("Total Paid", `Rs. ${params.totalPaidInr.toLocaleString("en-IN")}`);
    sumRow(
      "Balance Due",
      isPaidFull ? "Rs. 0" : `Rs. ${params.balanceDue.toLocaleString("en-IN")}`
    );

    y += 4;
    doc
      .moveTo(sumX, y)
      .lineTo(rightX, y)
      .lineWidth(1.25)
      .strokeColor("#0f172a")
      .stroke();
    y += 10;

    doc
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("Paid (This Receipt)", sumX, y);
    doc
      .fillColor(accent)
      .font("Helvetica-Bold")
      .fontSize(15)
      .text(`Rs. ${params.amountInr.toLocaleString("en-IN")}`, sumX, y - 2, {
        width: 240,
        align: "right",
      });

    y += 38;
    if (params.branding.terms) {
      doc
        .fillColor("#64748b")
        .font("Helvetica")
        .fontSize(9.5)
        .text(`Note: ${params.branding.terms}`, left, y, { width });
      y = doc.y + 24;
    }

    doc
      .moveTo(left, y)
      .lineTo(rightX, y)
      .lineWidth(0.75)
      .strokeColor("#e2e8f0")
      .stroke();
    y += 14;

    doc
      .fillColor("#94a3b8")
      .font("Helvetica")
      .fontSize(9.5)
      .text("Powered by ", left, y, { continued: true })
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .text("DumbleBee");

    doc
      .fillColor("#475569")
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text(
        params.branding.signatory || "Authorized Signatory",
        rightX - 180,
        y,
        {
          width: 180,
          align: "right",
        }
      );

    doc.end();
  });
}
