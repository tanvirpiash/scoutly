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

export default function ExportRegularPaymentForm({ mediaId, search }: { mediaId?: number[]; search?: string }) {
  const [isSubmitting, setSubmitState] = useState(false);
  const [exportRegularPaymentModal, setExportRegularPaymentModal] = useState(false);

  function exportRegularPaymenthandler() {
    setSubmitState(true);
    trpcClient.billing.payables.export.mutate({ payment_type: "regular", media_id: mediaId, search: search })
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        window.open(res.file_url, "_blank");
        setExportRegularPaymentModal(false);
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
      <AlertDialog open={exportRegularPaymentModal} onOpenChange={setExportRegularPaymentModal}>
        <AlertDialogTrigger
          render={<Button type='button' variant='export' className='hover:cursor-pointer relative' />}
        >
          <MdOutlineFileDownload size={16} /> Export
          {mediaId && mediaId?.length > 0 && (
            <Badge className='absolute -top-2 -right-2 h-4 min-w-4 rounded-full px-1 font-mono tabular-nums text-xs'>
              {mediaId.length}
            </Badge>
          )}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ready to Export?</AlertDialogTitle>
            <AlertDialogDescription>
              {mediaId && mediaId?.length > 0
                ? `You've selected ${mediaId.length} ${
                    mediaId.length === 1 ? "regular payment" : "regular payments"
                  } to export. The data will be downloaded as a excel file on your computer.`
                : "You're about to export all regular payments. All the data will be downloaded as a excel file on your computer."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type='button' variant='default' disabled={isSubmitting} onClick={exportRegularPaymenthandler}>
              Export {isSubmitting && <LucideLoader2 className='animate-spin' />}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
