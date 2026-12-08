"use client";
import { trpcClient } from "@/trpc/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { updateLeadType } from "@/lib/schema/leads/update";

import { cn } from "@/lib/utils";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader } from "lucide-react";
import { useDeferredValue, useEffect, useState } from "react";
import { ControllerRenderProps } from "react-hook-form";
import { useInView } from "react-intersection-observer";

export default function SearchableMedia({ field }: { field: ControllerRenderProps<updateLeadType> }) {
  const [searchValue, setSearchValue] = useState("");
  const deferredSearch = useDeferredValue(searchValue);
  const [scrollTrigger, isInView] = useInView();

  const { data, isLoading, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: ["AllMediaName", deferredSearch],
    queryFn: async ({ pageParam = 1 }) => {
      return await trpcClient.media.list.query({ search: deferredSearch, page: pageParam, per_page: 100 });
    },
    getNextPageParam: (lastPage) => {
      return lastPage.current_page < lastPage.last_page ? lastPage.current_page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  useEffect(() => {
    if (isInView && hasNextPage && !isLoading) {
      fetchNextPage();
    }
  }, [isInView, hasNextPage, isLoading, fetchNextPage]);

  return (
    <>
      <Popover>
        <PopoverTrigger
          render={<Button className='w-full items-center justify-between' type='button' variant='outline' />}
        >
          {field.value
            ? (() => {
                const selectedName = data?.pages.flatMap((page) => page.data).find((e) => e.id === field.value)
                  ?.user.name;
                return selectedName ? selectedName : "Select Media";
              })()
            : "Select Media"}
          <ChevronsUpDown className='opacity-50' />
        </PopoverTrigger>
        <PopoverContent initialFocus={false} className='w-80'>
          <Input
            type='search'
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder='Search Media...'
            className='h-9 mb-3'
          />
          <ScrollArea onWheel={(e) => e.stopPropagation()} className='h-40'>
            <div className='flex flex-col gap-1'>
              {data?.pages
                .flatMap((page) => page.data)
                .map((media, index) => (
                  <Item key={`${JSON.stringify(media)}-${index}`} variant='outline' size='sm' render={<div />}>
                    <ItemMedia>
                      <Check className={cn("ml-auto", media.id === field.value ? "opacity-100" : "opacity-0")} />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle
                        className='cursor-pointer'
                        onClick={() => {
                          field.onChange(media.id);
                        }}
                      >
                        {media.user.name}
                      </ItemTitle>
                    </ItemContent>
                  </Item>
                ))}
              {hasNextPage && (
                <div className='my-10 text-center text-muted-foreground'>
                  <div className='flex items-center justify-center' ref={scrollTrigger}>
                    <Loader className='animate-spin' size={40} />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>
    </>
  );
}
