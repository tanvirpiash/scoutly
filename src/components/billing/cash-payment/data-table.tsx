"use client";
import { useIsClient } from "@/hooks/use-is-client";
import { trpcClient } from "@/trpc/client";
import { Activity, Suspense, useEffect, useMemo, useState, ViewTransition } from "react";

import { Input } from "@/components/ui/input";

import {
  flexRender,
  getCoreRowModel,
  PaginationState,
  RowSelectionState,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table";

import { DataTablePagination } from "@/components/ui/pagination";
import { useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebouncedValue } from "@tanstack/react-pacer";
import { useQuery } from "@tanstack/react-query";

import { MdFilePresent } from "react-icons/md";

import { DataTableViewOptions } from "@/components/ui/datatable-view-options";
import { TiPin, TiPinOutline } from "react-icons/ti";
import { CashPaymentColumns } from "./data-table-columns";
import ExportCashPaymentForm from "./export";

function CashPaymentDataTableContent() {
  const { state } = useSidebar();
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [sorting, setSorting] = useState<SortingState>([
    {
      id: "id",
      desc: true,
    },
  ]);

  const [searchValue, setSearchValue] = useState("");
  const [debouncedValue] = useDebouncedValue(searchValue, {
    wait: 500,
    onExecute: () => setPagination((prev) => ({ ...prev, pageIndex: 0 })),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["CashPaymentList", pagination, sorting, debouncedValue],
    queryFn: () =>
      trpcClient.billing.cash.list.query({ search: debouncedValue, page: pagination.pageIndex + 1, per_page: pagination.pageSize, sort_by: sorting[0]?.id, sort_order: sorting[0]?.desc ? "desc" : "asc" }),
  });

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const table = useReactTable({
    data: data?.data ?? [],
    columns: CashPaymentColumns,
    getCoreRowModel: getCoreRowModel(),
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    manualPagination: true,
    manualFiltering: true,
    manualSorting: true,
    rowCount: data?.total ?? 0,
    state: {
      pagination,
      sorting,
      columnVisibility,
      rowSelection,
    },
  });

  const containerWidth = useMemo(() => {
    if (windowWidth >= 1024 && windowWidth <= 1280) {
      return state === "expanded" ? `calc(100% - ${-(windowWidth - 1280)}px)` : "auto";
    }
    return "auto";
  }, [windowWidth, state]);

  return (
    <div style={{ width: containerWidth }}>
      <div className="flex items-center justify-between py-4">
        <Input
          placeholder="Filter Cash Payment..."
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          className="max-w-sm"
        />

        <div className="flex items-center justify-center gap-2">
          <ExportCashPaymentForm
            transactionId={
              table.getState().rowSelection["all-select"]
                ? undefined
                : Object.entries(table.getState().rowSelection)
                    .filter((e) => e[1])
                    .map((e) => parseInt(e[0]))
            }
            search={debouncedValue}
          />
          <DataTableViewOptions table={table} />
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-rule bg-paper">
        <Table>
          <TableHeader className="overflow-hidden">
            <TableRow>
              {table.getHeaderGroups().map((headerGroup) =>
                headerGroup.headers.map((header, headerIndex) => (
                  <TableHead
                    style={{
                      left: `${header.column.getStart("left")}px`,
                    }}
                    className={`${header.column.getIsPinned() === "left" && "sticky z-10 bg-paper"}`}
                    key={`${header.column.id}-${headerIndex}`}
                  >
                    <div className="flex items-center justify-start gap-1 pr-1">
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanPin() && (
                        <button
                          onClick={() => {
                            const pinnedPosition = header.column.getIsPinned();
                            if (!pinnedPosition) {
                              header.column.pin("left");
                            } else {
                              header.column.pin(false);
                            }
                          }}
                        >
                          {header.column.getIsPinned() === "left" ? <TiPin /> : <TiPinOutline />}
                        </button>
                      )}
                    </div>
                  </TableHead>
                )),
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row, rowIndex) => (
                <TableRow
                  key={`${row.original.lead_uuid}-${rowIndex}`}
                  data-state={row.getIsSelected() && "selected"}
                  className="even:bg-brand-soft/40"
                >
                  {row.getVisibleCells().map((cell, cellIndex) => (
                    <TableCell
                      style={{
                        left: `${cell.column.getStart("left")}px`,
                      }}
                      className={`${cell.column.getIsPinned() === "left" && "sticky z-10 bg-paper"}`}
                      key={`${cell.row.original.lead_id}-${rowIndex}-${cellIndex}`}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                  <TableCell>
                    {row.original.attachment_url ? (
                      <a
                        href={row.original.attachment_url}
                        className="hover:cursor-pointer flex items-center justify-center bg-brand hover:bg-brand/60 h-7 w-7 rounded-lg"
                        target="_blank"
                      >
                        <MdFilePresent color="white" size={14} />
                      </a>
                    ) : (
                      ""
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : isLoading ? (
              <TableRow className="">
                <TableCell colSpan={CashPaymentColumns.length + 1} className="h-20 text-center">
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ) : (
              <TableRow>
                <TableCell colSpan={CashPaymentColumns.length + 1} className="h-24 text-center">
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="py-4">
        <DataTablePagination table={table} />
      </div>
    </div>
  );
}

function CashPaymentLoadingFallback() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between py-4">
        <Skeleton className="h-10 max-w-sm w-full" />
        <Skeleton className="h-10 w-24" />
      </div>
      <div className="overflow-hidden rounded-xl border border-rule bg-paper">
        <div className="p-4 space-y-3">
          <Skeleton className="h-12 w-full bg-brand/10" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
      <div className="py-4">
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}

export default function CashPaymentDataTable() {
  const isMounted = useIsClient();

  return (
    <Suspense fallback={<CashPaymentLoadingFallback />}>
      <Activity mode={isMounted ? "visible" : "hidden"}>
        <ViewTransition>
          <CashPaymentDataTableContent />
        </ViewTransition>
      </Activity>
    </Suspense>
  );
}
