"use client";

import { LeadItem } from "@/types/api";
import { ColumnDef } from "@tanstack/react-table";
import { Checkbox } from "../ui/checkbox";
import { Checkbox as CheckboxAlt } from "../ui/checkbox-three-step";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../ui/hover-card";
import { Badge } from "../ui/badge";

export const LeadsColumns: ColumnDef<LeadItem>[] = [
  {
    id: "select",
    header: ({ table }) => {
      const isAllSelected = Object.entries(table.getState().rowSelection).find((e) => e[0] === "all-select")?.[1];
      const isSomeSelected = Object.values(table.getState().rowSelection).some((e) => e);
      return (
        <>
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
                  table.setRowSelection((prev) => ({ ...prev, [e.original.id]: true }));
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
            aria-label='Select all'
          />
        </>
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
              return table.setRowSelection((prev) => ({ ...prev, [row.original.id]: true }));
            }
            return table.setRowSelection((prev) => ({
              ...prev,
              [row.original.id]: value,
              ["all-select"]: false,
            }));
          }}
          aria-label='Select row'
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
    id: "Lead ID",
    header: "Lead ID",
    cell: ({ row }) => row.original.uuid,
    enablePinning: false,
  },
  {
    id: "Media ID",
    header: "Media ID",
    cell: ({ row }) => row.original.media?.uuid,
    enablePinning: false,
  },
  {
    id: "Media Name",
    header: "Media Name",
    cell: ({ row }) => row.original.media?.user?.name,
    enablePinning: false,
  },
  {
    id: "Media Contact",
    header: "Media Contact",
    cell: ({ row }) => row.original.media?.user?.phone,
    enablePinning: false,
  },
  {
    id: "Lead Name",
    header: "Lead Name",
    cell: ({ row }) => {
      return row.original.name;
    },
    enablePinning: false,
  },
  {
    id: "Lead Type",
    header: "Lead Type",
    cell: ({ row }) => {
      const type = row.original.type;
      let color: string;

      switch (type) {
        case "Buyer":
          color = "var(--brand)";
          break;
        case "Seller":
          color = "var(--brand-accent)";
          break;
        case "Tenant":
          color = "var(--success)";
          break;
        default:
          color = "var(--warning)";
          break;
      }

      return (
        <Badge variant='default' style={{ background: `color-mix(in oklch, ${color} 14%, transparent)` }}>
          <span style={{ color: color }}>{type}</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
  {
    id: "Lead Contact",
    header: "Lead Contact",
    cell: ({ row }) => row.original.phone,
    enablePinning: false,
  },
  {
    id: "Lead Address",
    header: "Lead Address",
    cell: ({ row }) => {
      const addressLength = row.original.address.length;
      if (addressLength > 30) {
        return (
          <HoverCard>
            <HoverCardTrigger render={<div className='underline' />}>
              {row.original.address.slice(0, 30)} ...
            </HoverCardTrigger>
            <HoverCardContent className='w-80'>
              <div className='flex justify-between gap-4 text-xs'>{row.original.address}</div>
            </HoverCardContent>
          </HoverCard>
        );
      }
      return row.original.address;
    },
    enablePinning: false,
  },
  {
    id: "Lead Amount",
    header: "Lead Amount",
    cell: ({ row }) => row.original.amount,
    enablePinning: false,
  },
  {
    id: "Payment Status",
    header: "Payment Status",
    cell: ({ row }) => {
      const paymentStatus =
        row.original.media_payable_leads.length > 0 ? row.original.media_payable_leads[0].payment_status : "Unpaid";
      let color: string;

      switch (paymentStatus) {
        case "Paid":
          color = "var(--success)";
          break;
        default:
          color = "var(--danger)";
          break;
      }
      return (
        <Badge variant='default' style={{ background: `color-mix(in oklch, ${color} 14%, transparent)` }}>
          <span style={{ color: color }}>{paymentStatus}</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
  {
    id: "Lead Status",
    header: "Lead Status",
    cell: ({ row }) => {
      const status = row.original.status;
      let color: string;

      switch (status) {
        case "Pending":
          color = "var(--neutral)";
          break;
        case "Verified":
          color = "var(--brand-accent)";
          break;
        default:
          color = "var(--danger)";
          break;
      }
      return (
        <Badge variant='default' style={{ background: `color-mix(in oklch, ${color} 14%, transparent)` }}>
          <span style={{ color: color }}>{status}</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
  {
    id: "Lead Result",
    header: "Lead Result",
    cell: ({ row }) => {
      const result = row.original.result;
      let color: string;

      switch (result) {
        case "Pending":
          color = "var(--neutral)";
          break;
        case "Won":
          color = "var(--success)";
          break;
        case "Lost":
          color = "var(--warning)";
          break;
        default:
          color = "var(--warning)";
          break;
      }
      return (
        <Badge variant='default' style={{ background: `color-mix(in oklch, ${color} 14%, transparent)` }}>
          <span style={{ color: color }}>{result}</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
  {
    id: "Creation Date",
    header: "Creation Date",
    cell: ({ row }) =>
      row.original.created_at &&
      new Date(row.original.created_at)
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
  {
    id: "Regular Payment Date",
    header: "Regular Payment Date",
    cell: ({ row }) =>
      row.original.media_payable_leads.length > 0 &&
      row.original.media_payable_leads[0].paid_at &&
      new Date(row.original.media_payable_leads[0].paid_at)
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
  {
    id: "Verification Date",
    header: "Verification Date",
    cell: ({ row }) =>
      row.original.verified_at &&
      new Date(row.original.verified_at)
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
  {
    id: "Rejection Date",
    header: "Rejection Date",
    cell: ({ row }) =>
      row.original.rejected_at &&
      new Date(row.original.rejected_at)
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
  {
    id: "Lost Date",
    header: "Lost Date",
    cell: ({ row }) =>
      row.original.closed_at &&
      new Date(row.original.closed_at)
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
  {
    id: "Won Date",
    header: "Won Date",
    cell: ({ row }) =>
      row.original.won_at &&
      new Date(row.original.won_at)
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
];
