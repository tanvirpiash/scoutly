"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Checkbox as CheckboxAlt } from "@/components/ui/checkbox-three-step";
import { CashPaymentRecord } from "@/types/api";
import { ColumnDef } from "@tanstack/react-table";

export const CashPaymentColumns: ColumnDef<CashPaymentRecord>[] = [
  {
    id: "select",
    header: ({ table }) => {
      const isAllSelected = Object.entries(table.getState().rowSelection).find((e) => e[0] === "all-select")?.[1];
      const isSomeSelected = Object.values(table.getState().rowSelection).some((e) => e);
      return (
        <CheckboxAlt
          checked={(() => {
            if (isAllSelected) {
              return true;
            } else if (isSomeSelected) {
              return "indeterminate";
            }
            return false;
          })()}
          onCheckedChange={(check) => {
            const setAllToFalse = () =>
              Object.keys(table.getState().rowSelection).map((e) =>
                table.setRowSelection((prev) => ({ ...prev, [e]: false })),
              );
            const setAllToTrue = () =>
              table.getRowModel().rows.map((e) => {
                table.setRowSelection((prev) => ({ ...prev, [e.original.transaction_id]: true }));
              });

            switch (check) {
              case "checked":
                setAllToFalse();
                table.setRowSelection((prev) => ({ ...prev, ["all-select"]: true }));
                break;
              case "indeterminate":
                setAllToTrue();
                break;
              default:
                setAllToFalse();
                table.setRowSelection((prev) => ({ ...prev, "all-select": false }));
                break;
            }
          }}
          aria-label="Select all"
        />
      );
    },
    cell: ({ row, table }) => {
      const isAllSelected = Object.entries(table.getState().rowSelection).find((e) => e[0] === "all-select")?.[1];
      const isRowSelected = Object.entries(table.getState().rowSelection).find(
        (e) => parseInt(e[0]) === row.original.transaction_id,
      )?.[1];

      const setAllToFalse = () =>
        Object.keys(table.getState().rowSelection).map((e) =>
          table.setRowSelection((prev) => ({ ...prev, [e]: false })),
        );

      return (
        <Checkbox
          key={JSON.stringify(
            Object.keys(table.getState().rowSelection).find((e) => parseInt(e) === row.original.transaction_id),
          )}
          checked={isAllSelected || isRowSelected}
          onCheckedChange={(value: boolean) => {
            if (isAllSelected) {
              setAllToFalse();
              return table.setRowSelection((prev) => ({ ...prev, [row.original.transaction_id]: true }));
            }
            return table.setRowSelection((prev) => ({
              ...prev,
              [row.original.transaction_id]: value,
              ["all-select"]: false,
            }));
          }}
          aria-label="Select row"
        />
      );
    },
    enableSorting: false,
    enableHiding: false,
    enablePinning: true,
  },
  {
    id: "SL No.",
    header: "SL No.",
    cell: ({ row, table }) => {
      const pageIndex = table.getState().pagination.pageIndex;
      const pageSize = table.getState().pagination.pageSize;
      return pageIndex * pageSize + row.index + 1;
    },
    enablePinning: false,
  },
  {
    id: "Media ID",
    header: "Media ID",
    cell: ({ row }) => row.original.media_uuid,
    enablePinning: false,
  },
  {
    id: "Media Name",
    header: "Media Name",
    cell: ({ row }) => row.original.media_name,
    enablePinning: false,
  },
  {
    id: "Media Contact Number",
    header: "Media Contact Number",
    cell: ({ row }) => row.original.media_phone_number,
    enablePinning: false,
  },
  {
    id: "Lead ID",
    header: "Lead ID",
    cell: ({ row }) => row.original.lead_uuid,
    enablePinning: false,
  },
  {
    id: "Payment Amount",
    header: "Payment Amount",
    cell: ({ row }) => row.original.amount,
    enablePinning: false,
  },
  {
    id: "Remark",
    header: "Remark",
    cell: ({ row }) => row.original.remarks,
    enablePinning: false,
  },
  {
    id: "Payment Date",
    header: "Payment Date",
    cell: ({ row }) =>
      row.original.paid_at &&
      new Date(row.original.paid_at)
        .toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
];
