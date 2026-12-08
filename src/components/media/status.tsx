"use client";
import { trpcClient } from "@/trpc/client";

import { LucideLoader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { MediaItem } from "@/types/api";
import { useQueryClient } from "@tanstack/react-query";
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
import { Switch } from "../ui/switch";

export default function ChangeStatusForm({ mediaItem }: { mediaItem: MediaItem }) {
  const queryClient = useQueryClient();
  const [isSubmitting, setSubmitState] = useState(false);
  const [mediaStatusModal, setMediaStatusModal] = useState(false);

  function deleteMediahandler() {
    setSubmitState(true);
    const newStatus = mediaItem.status.toLowerCase() === "active" ? "inactive" : "active";
    trpcClient.media.setStatus.mutate({ id: mediaItem.id, status: newStatus })
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        if (!invalidateQueryAcrossTabs(["AllMedia"])) {
          queryClient.invalidateQueries({ queryKey: ["AllMedia"] });
        }
        toast.success(res.message);
        setMediaStatusModal(false);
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
      <AlertDialog open={mediaStatusModal} onOpenChange={setMediaStatusModal}>
        <AlertDialogTrigger render={<Button type='button' variant='ghost' className='' />}>
          <div className='flex items-center gap-2 justify-start'>
            <Switch
              className='data-checked:bg-[#0097C5]'
              defaultChecked={mediaItem.status.toLowerCase() === "active" ? true : false}
              id='status'
            />
            <span>{mediaItem.status}</span>
          </div>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              Please confirm that you want to {mediaItem.status.toLowerCase() === "active" ? "deactivate" : "activate"}{" "}
              this user account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type='button' variant='default' disabled={isSubmitting} onClick={deleteMediahandler}>
              {mediaItem.status.toLowerCase() === "active" ? "Deactivate" : "Activate"}
              {isSubmitting && <LucideLoader2 className='animate-spin' />}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
