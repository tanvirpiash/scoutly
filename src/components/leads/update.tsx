"use client";
import { trpcClient } from "@/trpc/client";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";

import { updateLeadSchema, updateLeadType } from "@/lib/schema/leads/update";
import { LeadItem } from "@/types/api";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { RiEditLine } from "react-icons/ri";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";
import SearchableMediaEntities from "./searchable-media";

export default function UpdateLeadForm({ leadItem }: { leadItem: LeadItem }) {
  const queryClient = useQueryClient();
  const [isSubmitting, setSubmitState] = useState(false);
  const [paymentInfoModal, setPaymentInfoModal] = useState(false);

  const form = useForm<updateLeadType>({
    resolver: valibotResolver(updateLeadSchema),
    defaultValues: {
      media_id: leadItem.media_id,
      type: leadItem.type,
      name: leadItem.name,
      phone: leadItem.phone,
      status: leadItem.status,
      result: leadItem.result,
      amount: leadItem.amount.toString(),
      address: leadItem.address,
    },
  });

  function onSubmit(data: updateLeadType) {
    setSubmitState(true);
    trpcClient.leads.update.mutate({ ...data, id: leadItem.id })
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        if (!invalidateQueryAcrossTabs(["AllLeads"])) {
          queryClient.invalidateQueries({ queryKey: ["AllLeads"] });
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
        <DialogContent showCloseButton={true} className='sm:max-w-xl max-h-[calc(100%-2rem)] overflow-y-auto'>
          <DialogHeader className='mb-8'>
            <DialogTitle className='flex items-center justify-start'>Update Lead Form</DialogTitle>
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
                        Media Name <span className='text-red-800'>*</span>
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
                  name='type'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Lead Type <span className='text-red-800'>*</span>
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} name={field.name}>
                        <FormControl>
                          <SelectTrigger className='w-auto'>
                            <SelectValue placeholder='Select Lead Type' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='Buyer'>Buyer</SelectItem>
                          <SelectItem value='Seller'>Seller</SelectItem>
                          <SelectItem value='Tenant'>Tenant</SelectItem>
                          <SelectItem value='Landlord'>Landlord</SelectItem>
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
                  name='name'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>
                        Lead Name<span className='text-red-800'>*</span>
                      </FormLabel>
                      <FormControl>
                        <Input {...field} type='text' className='w-auto' placeholder='Lead name' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
              </fieldset>

              <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
                <FormField
                  control={form.control}
                  name='status'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>Lead Status</FormLabel>
                      <Select
                        disabled={leadItem.status === "Verified"}
                        onValueChange={field.onChange}
                        value={field.value}
                        name={field.name}
                      >
                        <FormControl>
                          <SelectTrigger className='w-auto'>
                            <SelectValue placeholder='Select Lead Status' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='Pending'>Pending</SelectItem>
                          <SelectItem value='Verified'>Verified</SelectItem>
                          <SelectItem value='Rejected'>Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='result'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full md:w-1/2'>
                      <FormLabel className='gap-0.5'>Lead Result</FormLabel>
                      <Select
                        disabled={form.watch("status") === "Rejected" || leadItem.status === "Verified"}
                        onValueChange={field.onChange}
                        value={field.value}
                        name={field.name}
                      >
                        <FormControl>
                          <SelectTrigger className='w-auto'>
                            <SelectValue placeholder='Select Lead Result' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='Pending'>Pending</SelectItem>
                          <SelectItem value='Won'>Won</SelectItem>
                          <SelectItem value='Lost'>Lost</SelectItem>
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
                  name='amount'
                  render={({ field }) => (
                    <FormItem className='flex flex-col w-full'>
                      <FormLabel className='gap-0.5'>Lead Payment Amount</FormLabel>
                      <FormControl>
                        <Input {...field} disabled type='text' className='w-auto' placeholder='Lead Payment Amount' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </fieldset>
              <FormField
                control={form.control}
                name='address'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Lead Address<span className='text-red-800'>*</span>
                    </FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder='Lead Address' className='resize-none w-full' />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <fieldset className='flex items-center justify-end gap-2'>
                <DialogClose render={<Button variant='outline' type='button' />}>Cancel</DialogClose>
                <Button
                  className='flex items-center gap-3'
                  disabled={isSubmitting || !form.formState.isDirty}
                  type='submit'
                >
                  {isSubmitting && <LucideLoader2 className='animate-spin' />}
                  Update Lead
                </Button>
              </fieldset>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
