"use client";
import { trpcClient, toFormData } from "@/trpc/client";

import { compressImage } from "@/lib/compress-image";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { createCashPaymentSchema, createCashPaymentType } from "@/lib/schema/billing/cash-payment/create";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import SearchableLeadEntities from "./searchable-lead";
import SearchableMediaEntities from "./searchable-media";

export default function CreateCashPaymentForm() {
  const queryClient = useQueryClient();
  const [isSubmitting, setSubmitState] = useState(false);
  const [cashPaymentModal, setCashPaymentModal] = useState(false);
  const form = useForm<createCashPaymentType>({
    resolver: valibotResolver(createCashPaymentSchema),
  });

  function onSubmit(data: createCashPaymentType) {
    setSubmitState(true);
    trpcClient.billing.cash.create.mutate(toFormData(data))
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        if (!invalidateQueryAcrossTabs(["CashPaymentList"])) {
          queryClient.invalidateQueries({ queryKey: ["CashPaymentList"] });
        }
        toast.success(res.message);
        setCashPaymentModal(false);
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
      <Dialog onOpenChange={setCashPaymentModal} open={cashPaymentModal}>
        <DialogTrigger render={<Button type='button' />}>Add Record</DialogTrigger>
        <DialogContent showCloseButton={true} className='sm:max-w-xl max-h-[calc(100%-2rem)] overflow-y-auto'>
          <DialogHeader className='mb-8'>
            <DialogTitle className='flex items-center justify-start'>Add Cash Payment</DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-8'>
              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='media_id'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Media ID & Name <span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <div className='w-full'>
                          <SearchableMediaEntities field={field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='lead_id'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Lead ID <span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <div className='w-full'>
                          {form.getValues("media_id") ? (
                            <SearchableLeadEntities
                              key={JSON.stringify(form.watch("media_id"))}
                              mediaId={form.watch("media_id")}
                              field={field}
                            />
                          ) : (
                            <Input disabled {...field} type='text' className='w-full' placeholder='Lead ID' />
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>

              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='amount'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Payment Amount <span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} type='text' className='w-auto' placeholder='Payment Amount' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='file'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>Payment Attachment</FormLabel>
                      <FormControl>
                        <Input
                          type='file'
                          accept='image/jpeg,image/png,application/pdf'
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
              <FormField
                control={form.control}
                name='remarks'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Remarks<span className='text-red-800'>*</span>
                    </FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder='Remarks' className='resize-none w-full' />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <fieldset className='flex items-center justify-end gap-2'>
                <DialogClose render={<Button variant='outline' type='button' />}>Cancel</DialogClose>
                <Button
                  className='flex items-center gap-3'
                  disabled={!form.formState.isDirty || isSubmitting}
                  type='submit'
                >
                  {isSubmitting && <LucideLoader2 className='animate-spin' />}
                  Create Record
                </Button>
              </fieldset>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
