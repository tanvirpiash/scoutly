"use client";
import { trpcClient } from "@/trpc/client";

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

import { useState } from "react";

export default function ExportCashPaymentForm({
  transactionId,
  search,
}: {
  transactionId?: number[];
  search?: string;
}) {
  const [isSubmitting, setSubmitState] = useState(false);
  const [exportCashPaymentModal, setCashPaymentModal] = useState(false);

  function exportCashPaymenthandler() {
    setSubmitState(true);
    trpcClient.billing.cash.export.mutate({ transaction_id: transactionId, search: search })
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        window.open(res.file_url, "_blank");
        setCashPaymentModal(false);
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
      <AlertDialog open={exportCashPaymentModal} onOpenChange={setCashPaymentModal}>
        <AlertDialogTrigger render={<Button type='button' variant='export' className='relative' />}>
          <MdOutlineFileDownload size={16} /> Export
          {transactionId && transactionId?.length > 0 && (
            <Badge className='absolute -top-2 -right-2 h-4 min-w-4 rounded-full px-1 font-mono tabular-nums text-xs'>
              {transactionId.length}
            </Badge>
          )}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ready to Export?</AlertDialogTitle>
            <AlertDialogDescription>
              {transactionId && transactionId?.length > 0
                ? `You've selected ${transactionId.length} ${
                    transactionId.length === 1 ? "cash payment" : "cash payments"
                  } to export. The data will be downloaded as a excel file on your computer.`
                : "You're about to export all cash payments. All the data will be downloaded as a excel file on your computer."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type='button' variant='default' disabled={isSubmitting} onClick={exportCashPaymenthandler}>
              Export {isSubmitting && <LucideLoader2 className='animate-spin' />}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
