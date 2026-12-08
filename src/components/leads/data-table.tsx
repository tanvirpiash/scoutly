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
} from "@tanstack/react-table";

import { TiPin, TiPinOutline } from "react-icons/ti";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { useDebouncedValue } from "@tanstack/react-pacer";
import { useQuery } from "@tanstack/react-query";
import { DataTablePagination } from "../ui/pagination";
import { useSidebar } from "../ui/sidebar";
import { Skeleton } from "../ui/skeleton";
import ExportLeadsForm from "./export";
import ImportLeadsForm from "./import";

import { filterLeadType } from "@/lib/schema/leads/filter";
import { DataTableViewOptions } from "../ui/datatable-view-options";
import { LeadsColumns } from "./data-table-columns";
import LeadFilterForm from "./filter";
import UpdateLeadForm from "./update";

function LeadsDataTableContent() {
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

  const [columnFilters, setColumnFilters] = useState<filterLeadType>({
    type: undefined,
    status: undefined,
    result: undefined,
    paymentStatus: undefined,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["AllLeads", pagination, sorting, debouncedValue, columnFilters],
    queryFn: () =>
      trpcClient.leads.list.query({ search: debouncedValue, page: pagination.pageIndex + 1, per_page: pagination.pageSize, sort_by: sorting[0]?.id, sort_order: sorting[0]?.desc ? "desc" : "asc", type: columnFilters?.type, status: columnFilters?.status, result: columnFilters?.result, payment_status: columnFilters?.paymentStatus }),
  });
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
    columns: LeadsColumns,
    getCoreRowModel: getCoreRowModel(),
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    manualPagination: true,
    manualFiltering: true,
    manualSorting: true,
    rowCount: data?.total ?? 0,
    state: {
      pagination,
      sorting,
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
      <div className="flex items-center justify-center gap-3 md:justify-between py-4 md:flex-nowrap flex-wrap">
        <Input
          placeholder="Filter Leads..."
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          className="max-w-sm"
        />
        <div className="flex items-center justify-center gap-2 sm:flex-nowrap flex-wrap">
          <ExportLeadsForm
            id={
              table.getState().rowSelection["all-select"]
                ? undefined
                : Object.entries(table.getState().rowSelection)
                    .filter((e) => e[1])
                    .map((e) => parseInt(e[0]))
            }
            search={debouncedValue}
          />
          <ImportLeadsForm />
          <LeadFilterForm columnFilters={columnFilters} setColumnFilters={setColumnFilters} />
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
              <TableHead className="">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row, rowIndex) => (
                <TableRow
                  key={`${row.original.uuid}-${rowIndex}`}
                  data-state={row.getIsSelected() && "selected"}
                  className="even:bg-brand-soft/40"
                >
                  {row.getVisibleCells().map((cell, cellIndex) => (
                    <TableCell
                      style={{
                        left: `${cell.column.getStart("left")}px`,
                      }}
                      className={`${cell.column.getIsPinned() === "left" && "sticky z-10 bg-paper"}`}
                      key={`${cell.row.original.id}-${rowIndex}-${cellIndex}`}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                  <TableCell>
                    <UpdateLeadForm
                      key={`${row.original.id} + ${JSON.stringify(row.original)}-updateleadform-${rowIndex}`}
                      leadItem={row.original}
                    />
                  </TableCell>
                </TableRow>
              ))
            ) : isLoading ? (
              <TableRow className="">
                <TableCell colSpan={LeadsColumns.length + 1} className="h-20 text-center">
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ) : (
              <TableRow>
                <TableCell colSpan={LeadsColumns.length + 1} className="h-24 text-center">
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

function LeadsLoadingFallback() {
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

export default function LeadsDataTable() {
  const isMounted = useIsClient();

  return (
    <Suspense fallback={<LeadsLoadingFallback />}>
      <Activity mode={isMounted ? "visible" : "hidden"}>
        <ViewTransition>
          <LeadsDataTableContent />
        </ViewTransition>
      </Activity>
    </Suspense>
  );
}
