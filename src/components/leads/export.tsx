"use client";
import { trpcClient } from "@/trpc/client";

import { Button } from "@/components/ui/button";
import { LucideLoader2 } from "lucide-react";
import { MdOutlineFileDownload } from "react-icons/md";
import { toast } from "sonner";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../ui/alert-dialog";
import { Badge } from "../ui/badge";

export default function ExportLeadsForm({ id, search }: { id?: number[]; search?: string }) {
  const [isSubmitting, setSubmitState] = useState(false);
  const [exportLeadsModal, setExportLeadsModal] = useState(false);

  function exportLeadshandler() {
    setSubmitState(true);
    trpcClient.leads.export.mutate({ id: id, search: search })
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        window.open(res.file_url, "_blank");
        setExportLeadsModal(false);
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
      <AlertDialog open={exportLeadsModal} onOpenChange={setExportLeadsModal}>
        <AlertDialogTrigger render={<Button type='button' variant='export' className='relative' />}>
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
                    id.length === 1 ? "lead" : "leads"
                  } to export. The data will be downloaded as a excel file on your computer.`
                : "You're about to export all leads. All the data will be downloaded as a excel file on your computer."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type='button' variant='default' disabled={isSubmitting} onClick={exportLeadshandler}>
              Export {isSubmitting && <LucideLoader2 className='animate-spin' />}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
