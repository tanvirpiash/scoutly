"use client";
import { trpcClient } from "@/trpc/client";

import { Button } from "@/components/ui/button";
import { LucideLoader2 } from "lucide-react";
import { useState } from "react";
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
} from "../ui/alert-dialog";
import { Badge } from "../ui/badge";

export default function ExportMediaForm({ id, search }: { id?: number[]; search?: string }) {
  const [isSubmitting, setSubmitState] = useState(false);
  const [exportMediaModal, setExportMediaModal] = useState(false);

  function exportMediahandler() {
    setSubmitState(true);
    trpcClient.media.export.mutate({ id: id, search: search })
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        window.open(res.file_url, "_blank");
        setExportMediaModal(false);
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
      <AlertDialog open={exportMediaModal} onOpenChange={setExportMediaModal}>
        <AlertDialogTrigger render={<Button type='button' variant='export' className='relative' />}>
          <MdOutlineFileDownload /> Export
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
                ? `You've selected ${id.length} media ${
                    id.length === 1 ? "member" : "members"
                  } to export. The data will be downloaded as a excel file on your computer.`
                : "You're about to export all media members. All the data will be downloaded as a excel file on your computer."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type='button' variant='default' disabled={isSubmitting} onClick={exportMediahandler}>
              Export {isSubmitting && <LucideLoader2 className='animate-spin' />}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
