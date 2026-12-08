"use client";
import { trpcClient } from "@/trpc/client";
import { toDay } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { LucideLoader2 } from "lucide-react";
import { MdOutlineFileDownload } from "react-icons/md";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { paymentHistoryFilterType } from "@/lib/schema/billing/payment-history/filter";
import { useState } from "react";

export default function ExportPaymentHistoryForm({
  search,
  historyFilter,
  id,
}: {
  search: string;
  historyFilter?: paymentHistoryFilterType;
  id?: number[];
}) {
  const [isSubmitting, setSubmitState] = useState(false);
  const [exportPaymentHistoryModal, setExportPaymentHistoryModal] = useState(false);

  function exportPaymentHistoryhandler() {
    setSubmitState(true);
    trpcClient.billing.history.export.mutate({ search: search, id: id, payment_type: historyFilter?.paymentType, date_range: historyFilter?.dateRange?.map(toDay) })
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        window.open(res.file_url, "_blank");
        setExportPaymentHistoryModal(false);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message || "Something went wrong. Please try again.");
      })
      .finally(() => {
        setSubmitState(false);
      });
  }

  return (
    <>
      <AlertDialog open={exportPaymentHistoryModal} onOpenChange={setExportPaymentHistoryModal}>
        <AlertDialogTrigger
          render={<Button type='button' variant='export' className='hover:cursor-pointer relative' />}
        >
          <MdOutlineFileDownload size={16} /> Export
          {id && id?.length > 0 && (
            <Badge className='absolute -top-2 -right-2 h-4 min-w-4 rounded-full px-1 font-mono tabular-nums text-xs'>
              {id.length}
            </Badge>
          )}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ready to Export?</AlertDialogTitle>
            <AlertDialogDescription>
              {id && id?.length > 0
                ? `You've selected ${id.length} ${
                    id.length === 1 ? "payment history" : "payment histories"
                  } to export. The data will be downloaded as a excel file on your computer.`
                : "You're about to export all payment histories. All the data will be downloaded as a excel file on your computer."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type='button' variant='default' disabled={isSubmitting} onClick={exportPaymentHistoryhandler}>
              Export {isSubmitting && <LucideLoader2 className='animate-spin' />}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
