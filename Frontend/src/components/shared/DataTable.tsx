import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export type Column<T> = {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
};

export type ServerPaginationProps = {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
};

type DataTableProps<T> = {
  columns: Column<T>[];
  data: T[];
  getRowKey: (row: T) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  pageSize?: number;
  pagination?: ServerPaginationProps;
  renderMobileCard?: (row: T) => ReactNode;
};

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  emptyMessage = "No records found.",
  pageSize = 10,
  pagination,
  renderMobileCard,
}: DataTableProps<T>) {
  const [clientPage, setClientPage] = useState(1);
  const [prevDataLength, setPrevDataLength] = useState(data.length);

  if (prevDataLength !== data.length) {
    setPrevDataLength(data.length);
    setClientPage(1);
  }

  if (isLoading) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const isServer = Boolean(pagination);
  const activePage = pagination
    ? pagination.page
    : Math.min(clientPage, Math.max(1, Math.ceil(data.length / pageSize)));
  const activeLimit = pagination ? pagination.pageSize : pageSize;
  const totalItems = pagination ? pagination.total : data.length;
  const totalPages = pagination
    ? pagination.totalPages
    : Math.max(1, Math.ceil(data.length / pageSize));
  const startIdx = (activePage - 1) * activeLimit;

  const visibleData = isServer
    ? data
    : data.slice(startIdx, startIdx + activeLimit);

  const handlePageChange = (nextPage: number) => {
    if (pagination) {
      pagination.onPageChange(nextPage);
    } else {
      setClientPage(nextPage);
    }
  };

  const primaryCol = columns[0];
  const statusCol = columns
    .slice(1)
    .find(
      (c) => c.key === "status" || c.header.trim().toLowerCase() === "status"
    );
  const detailCols = columns
    .slice(1)
    .filter((c) => c.header.trim() !== "" && c !== statusCol);
  const actionCols = columns.slice(1).filter((c) => c.header.trim() === "");

  return (
    <div className="space-y-3">
      {/* Mobile Card View (< md) */}
      <div className="space-y-3 md:hidden">
        {visibleData.map((row) =>
          renderMobileCard ? (
            <div
              key={getRowKey(row)}
              className="overflow-hidden rounded-lg border bg-card text-sm shadow-2xs"
            >
              {renderMobileCard(row)}
            </div>
          ) : (
            <div
              key={getRowKey(row)}
              className="overflow-hidden rounded-lg border bg-card text-sm shadow-2xs"
            >
              {primaryCol && (
                <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3">
                  <div className="min-w-0 flex-1">{primaryCol.render(row)}</div>
                  {statusCol && (
                    <div className="shrink-0 pt-0.5">
                      {statusCol.render(row)}
                    </div>
                  )}
                </div>
              )}

              {detailCols.length > 0 && (
                <div className="divide-y divide-border/50 px-4">
                  {detailCols.map((col) => (
                    <div
                      key={col.key}
                      className="flex items-center justify-between gap-4 py-2.5 text-xs"
                    >
                      <span className="shrink-0 text-muted-foreground">
                        {col.header}
                      </span>
                      <div className="min-w-0 text-right font-medium">
                        {col.render(row)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {actionCols.length > 0 && (
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5">
                  {actionCols.map((col) => (
                    <div key={col.key}>{col.render(row)}</div>
                  ))}
                </div>
              )}
            </div>
          )
        )}
      </div>

      {/* Desktop Table View (md+) */}
      <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground uppercase">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 whitespace-nowrap ${col.className ?? ""}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {visibleData.map((row) => (
                <tr
                  key={getRowKey(row)}
                  className="transition-colors hover:bg-muted/30"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 ${col.className ?? ""}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {totalItems > activeLimit && (
        <div className="flex flex-col gap-2 rounded-lg border bg-card px-4 py-2.5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            Showing {startIdx + 1}–
            {Math.min(startIdx + activeLimit, totalItems)} of {totalItems}
          </span>
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <Button
              variant="outline"
              size="xs"
              disabled={activePage <= 1}
              onClick={() => handlePageChange(Math.max(1, activePage - 1))}
            >
              <ChevronLeft className="size-3.5" />
              Prev
            </Button>
            <span className="font-medium text-foreground">
              Page {activePage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="xs"
              disabled={activePage >= totalPages}
              onClick={() =>
                handlePageChange(Math.min(totalPages, activePage + 1))
              }
            >
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
