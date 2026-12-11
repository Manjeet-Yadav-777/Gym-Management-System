import { useEffect, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export type Column<T> = {
  key: string
  header: string
  className?: string
  render: (row: T) => ReactNode
}

export type ServerPaginationProps = {
  page: number
  totalPages: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
}

type DataTableProps<T> = {
  columns: Column<T>[]
  data: T[]
  getRowKey: (row: T) => string
  isLoading?: boolean
  emptyMessage?: string
  pageSize?: number
  pagination?: ServerPaginationProps
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  emptyMessage = "No records found.",
  pageSize = 10,
  pagination,
}: DataTableProps<T>) {
  const [clientPage, setClientPage] = useState(1)

  useEffect(() => {
    setClientPage(1)
  }, [data.length])

  if (isLoading) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
        Loading...
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    )
  }

  const isServer = Boolean(pagination)
  const activePage = pagination ? pagination.page : Math.min(clientPage, Math.max(1, Math.ceil(data.length / pageSize)))
  const activeLimit = pagination ? pagination.pageSize : pageSize
  const totalItems = pagination ? pagination.total : data.length
  const totalPages = pagination ? pagination.totalPages : Math.max(1, Math.ceil(data.length / pageSize))
  const startIdx = (activePage - 1) * activeLimit

  const visibleData = isServer
    ? data
    : data.slice(startIdx, startIdx + activeLimit)

  const handlePageChange = (nextPage: number) => {
    if (pagination) {
      pagination.onPageChange(nextPage)
    } else {
      setClientPage(nextPage)
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground uppercase">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3 py-2.5 whitespace-nowrap sm:px-4 sm:py-3 ${col.className ?? ""}`}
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
                    className={`px-3 py-2.5 sm:px-4 sm:py-3 ${col.className ?? ""}`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalItems > activeLimit && (
        <div className="flex flex-col gap-2 border-t bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            Showing {startIdx + 1}–{Math.min(startIdx + activeLimit, totalItems)}{" "}
            of {totalItems}
          </span>
          <div className="flex items-center gap-2">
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
  )
}
