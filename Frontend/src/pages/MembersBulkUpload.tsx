import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BulkCsvError } from "@/features/members/api/membersApi";
import { useBulkUploadMembers } from "@/features/members/hooks/useMembers";
import { usePlans } from "@/features/plans/hooks/usePlans";

const CSV_HEADERS = [
  "fullName",
  "phone",
  "email",
  "planName",
  "totalFeeInr",
  "notes",
] as const;

const COLUMN_DOCS = [
  {
    name: "fullName",
    required: true,
    rule: "Min 2 characters",
  },
  {
    name: "phone",
    required: true,
    rule: "10-15 digits, unique per gym",
  },
  {
    name: "email",
    required: false,
    rule: "Valid email address",
  },
  {
    name: "planName",
    required: true,
    rule: "Exact plan name from your gym",
  },
  {
    name: "totalFeeInr",
    required: false,
    rule: "Whole number >= 0 (auto-filled from plan if blank)",
  },
  {
    name: "notes",
    required: false,
    rule: "Any short note",
  },
] as const;

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export default function MembersBulkUpload() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { data: plans = [] } = usePlans();
  const { trigger: bulkUpload, isMutating } = useBulkUploadMembers();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<BulkCsvError[]>([]);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [copiedMode, setCopiedMode] = useState<"sheets" | "csv" | null>(null);

  const samplePlanPrimary = plans[0]?.name ?? "Monthly";
  const samplePlanPrimaryPrice = plans[0]?.priceInr;
  const samplePlanSecondary = plans[1]?.name ?? samplePlanPrimary;

  const dummyRows = useMemo(
    () => [
      [
        "Aarav Sharma",
        "9876543210",
        "aarav.sharma@example.com",
        samplePlanPrimary,
        samplePlanPrimaryPrice !== undefined
          ? String(samplePlanPrimaryPrice)
          : "1500",
        "Morning batch",
      ],
      [
        "Priya Verma",
        "9123456780",
        "priya.verma@example.com",
        samplePlanSecondary,
        "",
        "Evening cardio",
      ],
      ["Rohan Mehta", "9988776655", "", samplePlanPrimary, "0", "Trial member"],
    ],
    [samplePlanPrimary, samplePlanPrimaryPrice, samplePlanSecondary],
  );

  const tsvTemplate = useMemo(() => {
    const allRows = [CSV_HEADERS as readonly string[], ...dummyRows];
    return allRows.map((row) => row.join("\t")).join("\n");
  }, [dummyRows]);

  const csvTemplate = useMemo(() => {
    const allRows = [CSV_HEADERS as readonly string[], ...dummyRows];
    return allRows
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
      .join("\n");
  }, [dummyRows]);

  const detectedRowCount = useMemo(() => {
    if (!csvText.trim()) return 0;
    const lines = csvText
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);
    return Math.max(0, lines.length - 1);
  }, [csvText]);

  const resetFeedback = () => {
    setClientError(null);
    setServerError(null);
    setRowErrors([]);
    setImportedCount(null);
  };

  const handleFile = async (file: File) => {
    resetFeedback();
    const isCsv =
      file.name.toLowerCase().endsWith(".csv") ||
      file.type === "text/csv" ||
      file.type === "application/vnd.ms-excel";

    if (!isCsv) {
      setSelectedFile(null);
      setCsvText("");
      setClientError(
        "Only .csv files are accepted. Please export your sheet as CSV and try again.",
      );
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setCsvText("");
      setClientError("The selected CSV file is empty.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setSelectedFile(null);
      setCsvText("");
      setClientError("CSV file must be smaller than 2 MB.");
      return;
    }

    const content = await file.text();
    setSelectedFile(file);
    setCsvText(content);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setCsvText("");
    resetFeedback();
  };

  const handleUpload = async () => {
    if (!csvText) return;
    resetFeedback();

    try {
      const result = await bulkUpload(csvText);
      setImportedCount(result.importedCount);
      setSelectedFile(null);
      setCsvText("");
    } catch (err) {
      if (isAxiosError(err)) {
        const data = err.response?.data as
          | { message?: string; errors?: BulkCsvError[] }
          | undefined;
        setServerError(
          data?.message ?? "Failed to upload CSV. 0 members were imported.",
        );
        if (Array.isArray(data?.errors)) {
          setRowErrors(data.errors);
        }
      } else {
        setServerError("Unexpected error while uploading CSV.");
      }
    }
  };

  const handleCopy = async (mode: "sheets" | "csv") => {
    const text = mode === "sheets" ? tsvTemplate : csvTemplate;
    await navigator.clipboard.writeText(text);
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 2000);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([csvTemplate], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dumblebee-members-sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/members")}
          className="gap-1.5"
        >
          <ArrowLeft className="size-4" />
          Back to Members
        </Button>
      </div>

      <PageHeader
        title="Bulk Upload Members"
        description="Upload a CSV file to add multiple members at once. If any row has an error, 0 members will be imported."
      />

      <section className="rounded-xl border bg-card text-card-foreground shadow-xs">
        <div className="space-y-1.5 p-6 pb-4">
          <h2 className="flex items-center gap-2 text-base font-semibold leading-none">
            <Upload className="size-4 text-primary" />
            Upload CSV File
          </h2>
          <p className="text-sm text-muted-foreground">
            Only{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">.csv</code>{" "}
            files are accepted (max 1,000 members per upload). Bulk imported
            members will not trigger Welcome WhatsApp messages.
          </p>
        </div>
        <div className="space-y-4 p-6 pt-0">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/60 hover:bg-muted/30"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <FileSpreadsheet className="mb-3 size-10 text-muted-foreground" />
            <p className="text-sm font-medium">
              Click to choose a CSV file or drag &amp; drop it here
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Required columns: <code>fullName</code>, <code>phone</code>,{" "}
              <code>planName</code>
            </p>
          </div>

          {selectedFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-3">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="size-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(selectedFile.size / 1024).toFixed(1)} KB ·{" "}
                    {detectedRowCount} member row
                    {detectedRowCount === 1 ? "" : "s"} detected
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClear}
                  disabled={isMutating}
                >
                  <X className="size-3.5" />
                  Clear
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleUpload}
                  disabled={isMutating || !csvText}
                >
                  <Upload className="size-3.5" />
                  {isMutating ? "Validating & Importing..." : "Upload & Import"}
                </Button>
              </div>
            </div>
          )}

          {clientError && (
            <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{clientError}</span>
            </div>
          )}

          {importedCount !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>
                  Successfully imported <strong>{importedCount}</strong> member
                  {importedCount === 1 ? "" : "s"}!
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/members")}
              >
                View Members
              </Button>
            </div>
          )}

          {serverError && (
            <div className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
              <div className="flex items-start gap-2.5 text-sm font-medium text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{serverError}</span>
              </div>

              {rowErrors.length > 0 && (
                <div className="max-h-64 overflow-auto rounded-md border border-destructive/20 bg-background">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b bg-muted/80 text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Row</th>
                        <th className="px-3 py-2 font-medium">Column</th>
                        <th className="px-3 py-2 font-medium">Error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {rowErrors.map((err, idx) => (
                        <tr key={`${err.row}-${err.field}-${idx}`}>
                          <td className="px-3 py-2 font-mono font-medium">
                            #{err.row}
                          </td>
                          <td className="px-3 py-2 font-mono text-muted-foreground">
                            {err.field}
                          </td>
                          <td className="px-3 py-2 text-destructive">
                            {err.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border bg-card text-card-foreground shadow-xs">
        <div className="p-6 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold leading-none">
                CSV Format &amp; Sample Data
              </h2>
              <p className="text-sm text-muted-foreground">
                Copy this format and paste it directly into Google Sheets or
                Excel, add your members, and export as <code>.csv</code>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => void handleCopy("sheets")}
              >
                {copiedMode === "sheets" ? (
                  <Check className="size-3.5" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copiedMode === "sheets"
                  ? "Copied for Sheets / Excel!"
                  : "Copy Format (Sheets / Excel)"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopy("csv")}
              >
                {copiedMode === "csv" ? (
                  <Check className="size-3.5" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copiedMode === "csv" ? "Copied CSV!" : "Copy Raw CSV"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadSample}
              >
                <Download className="size-3.5" />
                Download Sample CSV
              </Button>
            </div>
          </div>
        </div>
        <div className="space-y-4 p-6 pt-0">
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-muted/50">
                <tr>
                  {CSV_HEADERS.map((header) => (
                    <th
                      key={header}
                      className="px-3 py-2.5 font-mono font-semibold"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {dummyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-muted/20">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 text-muted-foreground"
                      >
                        {cell || <span className="opacity-40">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {plans.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-md border bg-muted/20 px-2.5 py-1.5 text-[11px]">
              <span className="font-medium text-muted-foreground">
                Available plans (<code>planName</code>):
              </span>
              {plans.map((p) => (
                <Badge
                  key={p.id}
                  variant="outline"
                  className="px-1.5 py-0 text-[10px]"
                >
                  {p.name} (₹{p.priceInr})
                </Badge>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
            {COLUMN_DOCS.map((col) => (
              <div
                key={col.name}
                className="flex flex-col justify-between gap-1 rounded-md border bg-muted/20 px-2.5 py-1.5 text-[11px]"
              >
                <div className="flex items-center justify-between gap-1">
                  <code className="font-semibold text-foreground">
                    {col.name}
                  </code>
                  <Badge
                    variant={col.required ? "default" : "secondary"}
                    className="px-1.5 py-0 text-[10px]"
                  >
                    {col.required ? "Req" : "Opt"}
                  </Badge>
                </div>
                <p className="leading-tight text-muted-foreground">
                  {col.rule}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
