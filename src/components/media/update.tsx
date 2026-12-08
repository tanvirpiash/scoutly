"use client";
import { trpcClient, toFormData } from "@/trpc/client";

import { compressImage } from "@/lib/compress-image";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { updateMediaSchema, updateMediaType } from "@/lib/schema/media/update";

import { MediaItem } from "@/types/api";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { RiEditLine } from "react-icons/ri";
import { Badge } from "../ui/badge";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";

export default function UpdateMediaForm({ mediaItem }: { mediaItem: MediaItem }) {
  const queryClient = useQueryClient();
  const [isSubmitting, setSubmitState] = useState(false);
  const [paymentInfoModal, setPaymentInfoModal] = useState(false);

  const form = useForm<updateMediaType>({
    resolver: valibotResolver(updateMediaSchema),
    defaultValues: {
      uuid: mediaItem.uuid,
      name: mediaItem.user.name,
      phone: mediaItem.user.phone,
      designation: mediaItem.designation,
      mobile_banking: mediaItem.mobile_banking,
      mobile_banking_number: mediaItem.mobile_banking_number,
      photo: undefined,
      nid_number: mediaItem.nid_number ? mediaItem.nid_number : undefined,
      nid_front: undefined,
      nid_back: undefined,
      address: mediaItem.address,
    },
  });

  function onSubmit(data: updateMediaType) {
    setSubmitState(true);
    trpcClient.media.update.mutate(toFormData({ ...data, id: mediaItem.id }))
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        if (!invalidateQueryAcrossTabs(["AllMedia"])) {
          queryClient.invalidateQueries({ queryKey: ["AllMedia"] });
        }
        toast.success(res.message);
        setPaymentInfoModal(false);
        form.reset();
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
      <Dialog onOpenChange={setPaymentInfoModal} open={paymentInfoModal}>
        <DialogTrigger
          render={
            <Button
              type='button'
              variant='ghost'
              className='hover:cursor-pointer relative bg-[#01B8FF] hover:bg-[#01B8FF]/60 h-7 w-7'
            />
          }
        >
          <RiEditLine color='white' size={14} />
        </DialogTrigger>
        <DialogContent showCloseButton={true} className='sm:max-w-fit max-h-[calc(100%-2rem)] overflow-y-auto'>
          <DialogHeader className='mb-8'>
            <DialogTitle className='flex items-center justify-start'>Update Media Form</DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-8'>
              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='uuid'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Media ID<span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} disabled type='text' className='w-auto' placeholder='Media ID' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='name'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Media Name<span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} type='text' className='w-auto' placeholder='Media Name' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>

              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='phone'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Contact Number <span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} type='text' className='w-auto' placeholder='+8801|' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='designation'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Media Designation <span className='text-red-800'>*</span>
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} name={field.name}>
                        <FormControl>
                          <SelectTrigger className='w-auto'>
                            <SelectValue placeholder='Select Media Designation' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='Security'>Security</SelectItem>
                          <SelectItem value='Manager'>Manager</SelectItem>
                          <SelectItem value='Caretaker'>Caretaker</SelectItem>
                          <SelectItem value='Floating'>Floating</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>

              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='mobile_banking'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Mobile Banking Type <span className='text-red-800'>*</span>
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} name={field.name}>
                        <FormControl>
                          <SelectTrigger className='w-auto'>
                            <SelectValue placeholder='Select Banking Type' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='bKash'>bKash</SelectItem>
                          <SelectItem value='Nagad'>Nagad</SelectItem>
                          <SelectItem value='Rocket'>Rocket</SelectItem>
                          <SelectItem value='Upay'>Upay</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='mobile_banking_number'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Mobile Banking Number <span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} type='text' className='w-auto' placeholder='+8801|' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>

              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='photo'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full'>
                      <FormLabel className='gap-1'>
                        Media Photo
                        {mediaItem.photo && (
                          <a href={mediaItem.photo.path} target='_blank' rel='noopener noreferrer'>
                            <Badge className='text-xs' variant='secondary'>
                              View
                            </Badge>
                          </a>
                        )}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type='file'
                          accept='.jpg,.jpeg,.png,image/jpeg,image/png'
                          className='w-auto'
                          multiple={false}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            field.onChange(file ? await compressImage(file) : file);
                          }}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>
              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='nid_number'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full'>
                      <FormLabel className='gap-1'>NID No.</FormLabel>
                      <FormControl>
                        <Input {...field} type='text' className='w-auto' placeholder='NID No.' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>
              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='nid_front'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-1'>
                        Media NID Photo (Front)
                        {mediaItem.nid_front && (
                          <a href={mediaItem.nid_front.path} target='_blank' rel='noopener noreferrer'>
                            <Badge className='text-xs' variant='secondary'>
                              View
                            </Badge>
                          </a>
                        )}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type='file'
                          accept='.jpg,.jpeg,.png,image/jpeg,image/png'
                          className='w-auto'
                          multiple={false}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            field.onChange(file ? await compressImage(file) : file);
                          }}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='nid_back'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-1'>
                        Media NID Photo (Back)
                        {mediaItem.nid_back && (
                          <a href={mediaItem.nid_back.path} target='_blank' rel='noopener noreferrer'>
                            <Badge className='text-xs' variant='secondary'>
                              View
                            </Badge>
                          </a>
                        )}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type='file'
                          accept='.jpg,.jpeg,.png,image/jpeg,image/png'
                          className='w-auto'
                          multiple={false}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            field.onChange(file ? await compressImage(file) : file);
                          }}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>
              <>
                <FormField
                  control={form.control}
                  name='address'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Media Address<span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder='Media Address'
                          className='resize-none w-full'
                          onChange={field.onChange}
                          value={field.value}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          name={field.name}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>

              <fieldset className='flex items-center justify-end gap-2'>
                <DialogClose render={<Button variant='outline' type='button' />}>Cancel</DialogClose>
                <Button
                  className='flex items-center gap-3'
                  disabled={!form.formState.isDirty || isSubmitting}
                  type='submit'
                >
                  {isSubmitting && <LucideLoader2 className='animate-spin' />}
                  Update
                </Button>
              </fieldset>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
