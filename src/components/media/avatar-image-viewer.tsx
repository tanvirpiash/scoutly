"use client";

import { MediaItem } from "@/types/api";
import { useState } from "react";
import ImageViewer from "../image-viewer";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";

export default function AvatarImageView({ mediaItem }: { mediaItem: MediaItem }) {
  const [avatarImageViewModal, setAvatarImageViewModal] = useState(false);

  return (
    <>
      {mediaItem.photo?.path ? (
        <Dialog onOpenChange={setAvatarImageViewModal} open={avatarImageViewModal}>
          <DialogTrigger nativeButton={false} render={<Avatar className='cursor-pointer' />}>
            <AvatarImage src={mediaItem.photo?.path} alt='@shadcn' />
            <AvatarFallback>{mediaItem.user.name.slice(0, 2).toString().toUpperCase()}</AvatarFallback>
          </DialogTrigger>
          <DialogContent
            showCloseButton={true}
            className='sm:max-w-max max-h-[calc(100%-2rem)] overflow-y-auto overflow-hidden'
          >
            <DialogHeader className='mb-0 p-0'>
              <DialogTitle className='flex items-center justify-start'></DialogTitle>
            </DialogHeader>
            <div className='mx-auto my-auto'>
              <ImageViewer src={mediaItem.photo?.path} alt={mediaItem.photo?.original_name} />
            </div>
          </DialogContent>
        </Dialog>
      ) : (
        <Avatar>
          <AvatarImage src={mediaItem.photo?.path} alt='@shadcn' />
          <AvatarFallback>{mediaItem.user.name.slice(0, 2).toString().toUpperCase()}</AvatarFallback>
        </Avatar>
      )}
    </>
  );
}
