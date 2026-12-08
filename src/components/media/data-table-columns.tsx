"use client";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { MediaItem } from "@/types/api";
import { ColumnDef } from "@tanstack/react-table";
import { Checkbox } from "../ui/checkbox";
import { Checkbox as CheckboxAlt } from "../ui/checkbox-three-step";
import AvatarImageView from "./avatar-image-viewer";
import { Badge } from "../ui/badge";
import MediaRecordings from "./recordings";
import ChangeStatusForm from "./status";

export const MediaItemColumns: ColumnDef<MediaItem>[] = [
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
    id: "Voice Notes",
    header: "Voice Notes",
    cell: ({ row }) => {
      return (
        <MediaRecordings
          key={`${row.original.id} + ${JSON.stringify(row.original)}-updatemediaform-${row.index}`}
          mediaItem={row.original}
        />
      );
    },
    enablePinning: false,
  },
  {
    id: "Media ID",
    header: "Media ID",
    cell: ({ row }) => row.original.uuid,
    enablePinning: false,
  },
  {
    id: "Media Photo",
    header: "Media Photo",
    cell: ({ row }) => {
      return (
        <div className='ml-4'>
          <AvatarImageView mediaItem={row.original} />
        </div>
      );
    },
    enablePinning: false,
  },
  {
    id: "Media Name",
    header: "Media Name",
    cell: ({ row }) => row.original?.user?.name,
    enablePinning: false,
  },
  {
    id: "Media Designation",
    header: "Media Designation",
    cell: ({ row }) => row.original.designation,
    enablePinning: false,
  },
  {
    id: "Contact Number",
    header: "Contact Number",
    cell: ({ row }) => row.original?.user?.phone,
    enablePinning: false,
  },
  {
    id: "Banking Type",
    header: "Banking Type",
    cell: ({ row }) => {
      const mobileBanking = row.original.mobile_banking;
      let color: string;

      switch (mobileBanking) {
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
        <Badge variant='default' style={{ background: `color-mix(in oklch, ${color} 10%, transparent)` }}>
          <span style={{ color: color }}>{mobileBanking}</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
  {
    id: "Address",
    header: "Address",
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
    id: "Maturity Date",
    header: "Maturity Date",
    cell: ({ row }) =>
      row.original.maturity_date &&
      new Date(row.original.maturity_date)
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-"),
    enablePinning: false,
  },
  {
    id: "Total Amount Paid",
    header: "Total Amount Paid",
    cell: ({ row }) => row.original.total_amount_paid,
    enablePinning: false,
  },
  {
    id: "Bonus (Payable)",
    header: "Bonus (Payable)",
    cell: ({ row }) => row.original.total_receivable_bonus_amount,
    enablePinning: false,
  },
  {
    id: "Regular (Payable)",
    header: "Regular (Payable)",
    cell: ({ row }) => row.original.total_regular_payable_amount,
    enablePinning: false,
  },
  {
    id: "Verification Rate",
    header: "Verification Rate",
    cell: ({ row }) => {
      const verificationRate = row.original.verification_rate;
      let color: string;

      if (verificationRate >= 0 && verificationRate < 50) {
        color = "var(--warning)";
      } else if (verificationRate >= 50 && verificationRate < 80) {
        color = "var(--success)";
      } else {
        color = "var(--brand-accent)";
      }

      return (
        <Badge variant='default' style={{ background: `color-mix(in oklch, ${color} 10%, transparent)` }}>
          <span style={{ color: color }}>{verificationRate}%</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
  {
    id: "Success Rate",
    header: "Success Rate",
    cell: ({ row }) => {
      const successRate = row.original.success_rate;
      let color: string;

      if (successRate >= 0 && successRate < 50) {
        color = "var(--warning)";
      } else if (successRate >= 50 && successRate < 80) {
        color = "var(--success)";
      } else {
        color = "var(--brand-accent)";
      }

      return (
        <Badge variant='default' style={{ background: `color-mix(in oklch, ${color} 10%, transparent)` }}>
          <span style={{ color: color }}>{successRate}%</span>
        </Badge>
      );
    },
    enablePinning: false,
  },
  {
    id: "Total Leads Provided",
    header: "Total Leads Provided",
    cell: ({ row }) => row.original.total_leads_provided,
    enablePinning: false,
  },
  {
    id: "Total Verified Leads",
    header: "Total Verified Leads",
    cell: ({ row }) => row.original.total_verified_leads,
    enablePinning: false,
  },
  {
    id: "Total Successful Leads",
    header: "Total Successful Leads",
    cell: ({ row }) => row.original.total_successfull_leads,
    enablePinning: false,
  },
  {
    id: "Status",
    header: () => <div className='pl-3'>Status</div>,
    cell: ({ row }) => (
      <div className='flex items-center justify-center'>
        <ChangeStatusForm
          key={`${JSON.stringify(row.original)}-changestatusform-${row.index}`}
          mediaItem={row.original}
        />
      </div>
    ),
    enablePinning: false,
  },
];
