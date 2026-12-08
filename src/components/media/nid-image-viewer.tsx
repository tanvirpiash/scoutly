"use client";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { MediaItem } from "@/types/api";
import { useEffect, useState } from "react";
import { MdFilePresent } from "react-icons/md";
import ImageViewer from "../image-viewer";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";

export default function NIDImageView({ mediaItem }: { mediaItem: MediaItem }) {
  const [paymentInfoModal, setPaymentInfoModal] = useState(false);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const handleApi = (next: CarouselApi) => {
    setApi(next);
    if (next) {
      setCount(next.scrollSnapList().length);
      setCurrent(next.selectedScrollSnap() + 1);
    }
  };

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setCurrent(api.selectedScrollSnap() + 1);
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!paymentInfoModal || !api) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        api.scrollNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        api.scrollPrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [api, paymentInfoModal]);

  // Swipe detection
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    setTouchEnd(e.changedTouches[0].clientX);
    handleSwipe();
  };

  const handleSwipe = () => {
    if (!api) return;

    const swipeThreshold = 50; // minimum distance for a swipe
    const distance = touchStart - touchEnd;

    if (Math.abs(distance) > swipeThreshold) {
      if (distance > 0) {
        // Swiped left, move to next image
        api.scrollNext();
      } else {
        // Swiped right, move to previous image
        api.scrollPrev();
      }
    }
  };

  return (
    <>
      {mediaItem.nid_front?.path || mediaItem.nid_back?.path ? (
        <Dialog onOpenChange={setPaymentInfoModal} open={paymentInfoModal}>
          <DialogTrigger
            render={
              <Button
                type='button'
                variant='ghost'
                className='hover:cursor-pointer relative bg-[#6259CA] hover:bg-[#6259CA]/60 h-7 w-7'
              />
            }
          >
            <MdFilePresent color='white' size={14} />
          </DialogTrigger>
          <DialogContent
            showCloseButton={true}
            className='sm:max-w-max max-h-[calc(100%-2rem)] overflow-y-auto overflow-hidden px-20'
          >
            <DialogHeader className='mb-0'>
              <DialogTitle className='flex items-center justify-start'></DialogTitle>
            </DialogHeader>
            <div className='mx-auto my-auto' onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
              <Carousel
                opts={{
                  watchDrag: false,
                }}
                setApi={handleApi}
                className='w-full max-w-2xl'
              >
                <CarouselContent className='max-w-full'>
                  {[mediaItem.nid_front, mediaItem.nid_back].map(
                    (imgItem, index) =>
                      imgItem?.path && (
                        <CarouselItem key={`${imgItem.original_name}-${index}`}>
                          <ImageViewer key={`${imgItem.path}-${current}`} src={imgItem.path} alt={`imgItem-${index}`} />
                        </CarouselItem>
                      ),
                  )}
                </CarouselContent>
                <CarouselPrevious />
                <CarouselNext />
              </Carousel>
              <div className='text-muted-foreground py-2 text-center text-sm'>
                Image {current} of {count}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      ) : (
        <Button
          type='button'
          variant='ghost'
          className='hover:cursor-pointer relative bg-[#6259CA] hover:bg-[#6259CA]/60 h-7 w-7'
          disabled
        >
          <MdFilePresent color='white' size={14} />
        </Button>
      )}
    </>
  );
}
