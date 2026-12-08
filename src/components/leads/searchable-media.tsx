"use client";
import { trpcClient } from "@/trpc/client";

import { updateLeadType } from "@/lib/schema/leads/update";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@tanstack/react-pacer";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader } from "lucide-react";
import { useEffect, useState } from "react";
import { ControllerRenderProps } from "react-hook-form";
import { TbMoodEmpty } from "react-icons/tb";
import { useInView } from "react-intersection-observer";
import { Button } from "../ui/button";
import { Empty, EmptyContent, EmptyDescription } from "../ui/empty";
import { Input } from "../ui/input";
import { Item, ItemContent, ItemMedia, ItemTitle } from "../ui/item";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { ScrollArea } from "../ui/scroll-area";

export default function SearchableMediaEntities({ field }: { field: ControllerRenderProps<updateLeadType> }) {
  const [scrollTrigger, isInView] = useInView();
  const queryClient = useQueryClient();

  const [searchValue, setSearchValue] = useState("");
  const [deferredSearch] = useDebouncedValue(searchValue, {
    wait: 500,
    onExecute: () =>
      queryClient.invalidateQueries({
        queryKey: ["AllMediaNameInfinite", deferredSearch],
      }),
  });

  const { data, isPending, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: ["AllMediaNameInfinite", deferredSearch],
    queryFn: async ({ pageParam = 1 }) => {
      return await trpcClient.media.list.query({ search: deferredSearch, page: pageParam, per_page: 100 });
    },
    getNextPageParam: (lastPage) => {
      return lastPage.current_page < lastPage.last_page ? lastPage.current_page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  useEffect(() => {
    if (isInView && hasNextPage && !isPending) {
      fetchNextPage();
    }
  }, [isInView, hasNextPage, isPending, fetchNextPage]);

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
                  <Item
                    key={`${JSON.stringify(media)}-${index}`}
                    className='py-2'
                    variant='outline'
                    size='sm'
                    render={<div />}
                  >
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
              {isPending && (
                <Empty>
                  <EmptyContent>
                    <Loader className='animate-spin' size={48} />
                    <EmptyDescription>Loading...</EmptyDescription>
                  </EmptyContent>
                </Empty>
              )}
              {data?.pages.flatMap((page) => page.data).length === 0 && (
                <Empty>
                  <EmptyContent>
                    <TbMoodEmpty size={48} />
                    <EmptyDescription>No Media Found!</EmptyDescription>
                  </EmptyContent>
                </Empty>
              )}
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
