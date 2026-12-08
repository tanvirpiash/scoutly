"use client";
import { trpcClient } from "@/trpc/client";

import { LucideLoader2, LucideTrash } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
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

export default function DeleteMediaForm({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const [isSubmitting, setSubmitState] = useState(false);
  const [deleteMediaModal, setDeleteMediaModal] = useState(false);

  function deleteMediahandler(id: number) {
    setSubmitState(true);
    trpcClient.media.delete.mutate({ id: id })
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        if (!invalidateQueryAcrossTabs(["AllMedia"])) {
          queryClient.invalidateQueries({ queryKey: ["AllMedia"] });
        }
        toast.success(res.message);
        setDeleteMediaModal(false);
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
      <AlertDialog open={deleteMediaModal} onOpenChange={setDeleteMediaModal}>
        <AlertDialogTrigger
          render={
            <Button
              type='button'
              variant='ghost'
              className='hover:cursor-pointer relative bg-red-400 hover:bg-red-400/60 h-7 w-7'
            />
          }
        >
          <LucideTrash color='white' size={12} />
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your account and remove your data from our
              servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type='button' variant='destructive' disabled={isSubmitting} onClick={() => deleteMediahandler(id)}>
              Delete {isSubmitting && <LucideLoader2 className='animate-spin' />}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
