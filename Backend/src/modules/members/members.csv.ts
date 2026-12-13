export type BulkCsvError = {
  row: number;
  field: string;
  message: string;
};

export type ParsedMemberCsvRow = {
  rowNumber: number;
  fullName: string;
  phone: string;
  email: string;
  planName: string;
  totalFeeInr?: number;
  notes: string;
};

const CANONICAL_HEADERS: Record<
  string,
  keyof Omit<ParsedMemberCsvRow, "rowNumber">
> = {
  fullname: "fullName",
  phone: "phone",
  email: "email",
  planname: "planName",
  totalfeeinr: "totalFeeInr",
  notes: "notes",
};

const REQUIRED_HEADERS: Array<keyof Omit<ParsedMemberCsvRow, "rowNumber">> = [
  "fullName",
  "phone",
  "planName",
];

const MAX_BULK_ROWS = 1000;
const PHONE_REGEX = /^\d{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Parses RFC-4180 CSV text into rows of string cells while preserving
 * 1-based physical line numbers for accurate error reporting.
 */
export function parseCsvRecords(
  rawText: string,
): Array<{ lineNumber: number; cells: string[] }> {
  const text = rawText.replace(/^\uFEFF/, "");
  const records: Array<{ lineNumber: number; cells: string[] }> = [];

  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;
  let rowStartLine = 1;
  let currentLine = 1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === "\n") currentLine++;
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      continue;
    }

    if (ch === ",") {
      currentRow.push(currentCell);
      currentCell = "";
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") {
        i++;
      }
      currentRow.push(currentCell);
      if (currentRow.some((cell) => cell.trim() !== "")) {
        records.push({ lineNumber: rowStartLine, cells: currentRow });
      }
      currentRow = [];
      currentCell = "";
      currentLine++;
      rowStartLine = currentLine;
      continue;
    }

    currentCell += ch;
  }

  if (inQuotes) {
    throw new Error(`Unclosed quote starting at row ${rowStartLine}`);
  }

  currentRow.push(currentCell);
  if (currentRow.some((cell) => cell.trim() !== "")) {
    records.push({ lineNumber: rowStartLine, cells: currentRow });
  }

  return records;
}

export function parseAndValidateMemberCsv(csvText: string): {
  rows: ParsedMemberCsvRow[];
  errors: BulkCsvError[];
} {
  let records: Array<{ lineNumber: number; cells: string[] }>;
  try {
    records = parseCsvRecords(csvText);
  } catch (err) {
    return {
      rows: [],
      errors: [
        {
          row: 1,
          field: "csv",
          message: err instanceof Error ? err.message : "Invalid CSV syntax",
        },
      ],
    };
  }

  if (records.length === 0) {
    return {
      rows: [],
      errors: [{ row: 1, field: "csv", message: "CSV file is empty" }],
    };
  }

  const headerRecord = records[0];
  const columnMap = new Map<
    number,
    keyof Omit<ParsedMemberCsvRow, "rowNumber">
  >();
  const seenHeaders = new Set<string>();
  const errors: BulkCsvError[] = [];

  headerRecord.cells.forEach((rawHeader, idx) => {
    const trimmed = rawHeader.trim();
    const normalized = trimmed.toLowerCase();
    const canonical = CANONICAL_HEADERS[normalized];

    if (!canonical) {
      errors.push({
        row: headerRecord.lineNumber,
        field: trimmed || `column_${idx + 1}`,
        message: `Unknown column "${trimmed}". Allowed columns: fullName, phone, email, planName, totalFeeInr, notes`,
      });
      return;
    }

    if (seenHeaders.has(canonical)) {
      errors.push({
        row: headerRecord.lineNumber,
        field: canonical,
        message: `Duplicate column "${canonical}"`,
      });
      return;
    }

    seenHeaders.add(canonical);
    columnMap.set(idx, canonical);
  });

  for (const required of REQUIRED_HEADERS) {
    if (!seenHeaders.has(required)) {
      errors.push({
        row: headerRecord.lineNumber,
        field: required,
        message: `Missing required column "${required}"`,
      });
    }
  }

  if (errors.length > 0) {
    return { rows: [], errors };
  }

  const dataRecords = records.slice(1);
  if (dataRecords.length === 0) {
    return {
      rows: [],
      errors: [
        {
          row: 2,
          field: "csv",
          message: "CSV must contain at least 1 member row below the header",
        },
      ],
    };
  }

  if (dataRecords.length > MAX_BULK_ROWS) {
    return {
      rows: [],
      errors: [
        {
          row: 1,
          field: "csv",
          message: `Maximum ${MAX_BULK_ROWS} members can be uploaded at once (found ${dataRecords.length})`,
        },
      ],
    };
  }

  const rows: ParsedMemberCsvRow[] = [];

  for (const record of dataRecords) {
    if (record.cells.length > headerRecord.cells.length) {
      errors.push({
        row: record.lineNumber,
        field: "csv",
        message: `Expected ${headerRecord.cells.length} columns but found ${record.cells.length}`,
      });
      continue;
    }

    const raw: Record<string, string> = {};
    columnMap.forEach((key, colIdx) => {
      raw[key] = (record.cells[colIdx] ?? "").trim();
    });

    const fullName = raw.fullName ?? "";
    const phone = raw.phone ?? "";
    const email = raw.email ?? "";
    const planName = raw.planName ?? "";
    const totalFeeRaw = raw.totalFeeInr ?? "";
    const notes = raw.notes ?? "";

    if (fullName.length < 2) {
      errors.push({
        row: record.lineNumber,
        field: "fullName",
        message: "Full name must be at least 2 characters",
      });
    }

    if (!PHONE_REGEX.test(phone)) {
      errors.push({
        row: record.lineNumber,
        field: "phone",
        message: "Phone must be 10 to 15 digits (numbers only)",
      });
    }

    if (email && !EMAIL_REGEX.test(email)) {
      errors.push({
        row: record.lineNumber,
        field: "email",
        message: `Invalid email "${email}"`,
      });
    }

    if (!planName) {
      errors.push({
        row: record.lineNumber,
        field: "planName",
        message: "Plan name is required",
      });
    }

    let totalFeeInr: number | undefined;
    if (totalFeeRaw !== "") {
      const parsed = Number(totalFeeRaw);
      if (!Number.isInteger(parsed) || parsed < 0) {
        errors.push({
          row: record.lineNumber,
          field: "totalFeeInr",
          message: `totalFeeInr must be a non-negative whole number (got "${totalFeeRaw}")`,
        });
      } else {
        totalFeeInr = parsed;
      }
    }

    rows.push({
      rowNumber: record.lineNumber,
      fullName,
      phone,
      email,
      planName,
      totalFeeInr,
      notes,
    });
  }

  return { rows, errors };
}
