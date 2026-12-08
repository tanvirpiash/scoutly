"use client";

import { Button } from "@/components/ui/button";
import { MediaItem } from "@/types/api";
import { useState } from "react";
import { MdLibraryMusic } from "react-icons/md";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { MediaRecordingsPlayer } from "./recordings-player";
import { Badge } from "../ui/badge";
import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { useQueryClient } from "@tanstack/react-query";

export default function MediaRecordings({ mediaItem }: { mediaItem: MediaItem }) {
  const queryClient = useQueryClient();
  const [audioPlayModal, setAudioPlayModal] = useState(false);

  return (
    <>
      <Dialog
        onOpenChange={(openState) => {
          if (!openState) {
            if (!invalidateQueryAcrossTabs(["AllMedia"])) {
              queryClient.invalidateQueries({ queryKey: ["AllMedia"] });
            }
          }
          setAudioPlayModal(openState);
        }}
        open={audioPlayModal}
      >
        <DialogTrigger
          render={
            <Button
              size='sm'
              type='button'
              variant='ghost'
              className='hover:cursor-pointer relative bg-[#0097C4] hover:bg-[#0097C4]/60 h-7 w-7 p-0'
            />
          }
        >
          {mediaItem.unread_recordings_count && mediaItem.unread_recordings_count > 0 ? (
            <Badge
              variant='destructive'
              className='absolute -top-2 -right-2 h-4 min-w-4 rounded-full px-1 font-mono tabular-nums text-xs'
            >
              {mediaItem.unread_recordings_count}
            </Badge>
          ) : null}
          <MdLibraryMusic color='white' size={14} />
        </DialogTrigger>
        <DialogContent
          showCloseButton={true}
          className='sm:max-w-max max-h-[calc(100%-2rem)] overflow-y-auto overflow-hidden'
        >
          <DialogHeader className='mb-0'>
            <DialogTitle className='flex items-center justify-start'></DialogTitle>
          </DialogHeader>
          <MediaRecordingsPlayer mediaId={mediaItem.id} />
        </DialogContent>
      </Dialog>
    </>
  );
}
