"use client";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Checkbox as CheckboxAlt } from "@/components/ui/checkbox-three-step";
import { Payment } from "@/types/api";
import { ColumnDef } from "@tanstack/react-table";

export const PaymentHistoryColumns: ColumnDef<Payment>[] = [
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
                table.setRowSelection((prev) => ({
                  ...prev,
                  [e.original.id]: true,
                }));
              });

            switch (check) {
              case "checked":
                setAllToFalse();
                table.setRowSelection((prev) => ({
                  ...prev,
                  ["all-select"]: true,
                }));
                break;
              case "indeterminate":
                setAllToTrue();
                break;
              default:
                setAllToFalse();
                table.setRowSelection((prev) => ({
                  ...prev,
                  "all-select": false,
                }));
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
        (e) => parseInt(e[0]) === row.original.id,
      )?.[1];

      const setAllToFalse = () =>
        Object.keys(table.getState().rowSelection).map((e) =>
          table.setRowSelection((prev) => ({ ...prev, [e]: false })),
        );

      return (
        <Checkbox
          key={JSON.stringify(Object.keys(table.getState().rowSelection).find((e) => parseInt(e) === row.original.id))}
          checked={isAllSelected || isRowSelected}
          onCheckedChange={(value: boolean) => {
            if (isAllSelected) {
              setAllToFalse();
              return table.setRowSelection((prev) => ({
                ...prev,
                [row.original.id]: true,
              }));
            }
            return table.setRowSelection((prev) => ({
              ...prev,
              [row.original.id]: value,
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
    id: "Banking Type",
    header: "Banking Type",
    cell: ({ row }) => {
      const bankingType = row.original.banking_type;
      let color: string;

      switch (bankingType) {
        case "bKash":
          color = "var(--bank-bkash)";
          break;
        case "Nagad":
          color = "var(--bank-nagad)";
          break;
        case "Rocket":
          color = "var(--bank-rocket)";
          break;
        default:
          color = "var(--bank-upay)";
          break;
      }
      return (
        <Badge variant="default" style={{ background: `color-mix(in oklch, ${color} 10%, transparent)` }}>
          <span style={{ color: color }}>{bankingType}</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
  {
    id: "Mobile Banking Number",
    header: "Mobile Banking Number",
    cell: ({ row }) => row.original.mobile_banking_number,
    enablePinning: false,
  },
  {
    id: "Paid Amount",
    header: "Paid Amount",
    cell: ({ row }) => row.original.paid_amount,
    enablePinning: false,
  },
  {
    id: "Transaction ID",
    header: "Transaction ID",
    cell: ({ row }) => row.original.transaction_id,
    enablePinning: false,
  },
  {
    id: "Transaction Date",
    header: "Transaction Date",
    cell: ({ row }) =>
      row.original.transaction_date &&
      new Date(row.original.transaction_date)
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
  {
    id: "Payment Type",
    header: "Payment Type",
    cell: ({ row }) => {
      const paymentType = row.original.payment_type;
      let color: string;

      switch (paymentType) {
        case "Regular":
          color = "var(--bank-bkash)";
          break;
        case "Cash":
          color = "var(--bank-nagad)";
          break;
        default:
          color = "var(--bank-upay)";
          break;
      }
      return (
        <Badge variant="default" style={{ background: `color-mix(in oklch, ${color} 10%, transparent)` }}>
          <span style={{ color: color }}>{paymentType}</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
];
