"use client";
import { trpcClient } from "@/trpc/client";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { createLeadSchema, createLeadType } from "@/lib/schema/leads/create";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";
import SearchableMediaEntities from "./searchable-media";
import { savePaymentSettingsType } from "@/lib/schema/settings/payment";
import { saveAppSettingsType } from "@/lib/schema/settings/app";

export default function CreateLeadForm() {
  const { data } = useQuery({
    queryKey: ["ViewAllSettings"],
    queryFn: async () => {
      const res = await trpcClient.settings.list.query();
      if (!res.status) {
        return {};
      }
      const paymentSettingsKeys = [
        "bonus_payment_cycle",
        "bonus_payment_tenure",
        "lead_referral_payment",
        "lead_payment_tenure",
      ];

      const forPaymentSettings = Object.fromEntries(
        res.data
          .filter((e) => paymentSettingsKeys.includes(e.key))
          .map((e) => [e.key, e.key === "bonus_payment_tenure" ? Number(e.value) : e.value]),
      ) as unknown as savePaymentSettingsType;

      const forAppSettings = Object.fromEntries(
        res.data.filter((e) => !paymentSettingsKeys.includes(e.key)).map((e) => [e.key, e.value]),
      ) as unknown as saveAppSettingsType;

      return {
        forPaymentSettings,
        forAppSettings,
      };
    },
  });
  const queryClient = useQueryClient();
  const [isSubmitting, setSubmitState] = useState(false);
  const [createLeadModal, setCreateLeadModal] = useState(false);
  const form = useForm<createLeadType>({
    resolver: valibotResolver(createLeadSchema),
    defaultValues: {
      status: "Pending",
      result: "Pending",
    },
  });

  function onSubmit(data: createLeadType) {
    setSubmitState(true);
    trpcClient.leads.create.mutate(data)
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        if (!invalidateQueryAcrossTabs(["AllLeads"])) {
          queryClient.invalidateQueries({ queryKey: ["AllLeads"] });
        }
        toast.success(res.message);
        setCreateLeadModal(false);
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
      <Dialog onOpenChange={setCreateLeadModal} open={createLeadModal}>
        <DialogTrigger render={<Button type='button' />}>Create Lead</DialogTrigger>
        <DialogContent showCloseButton={true} className='sm:max-w-xl max-h-[calc(100%-2rem)] overflow-y-auto'>
          <DialogHeader className='mb-8'>
            <DialogTitle className='flex items-center justify-start'>Create Lead Form</DialogTitle>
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
                      <Select onValueChange={field.onChange} value={field.value} name={field.name}>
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
                      <Select onValueChange={field.onChange} value={field.value} name={field.name}>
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
                        <Input
                          {...field}
                          defaultValue={data?.forPaymentSettings?.lead_referral_payment}
                          type='text'
                          className='w-auto'
                          placeholder='Lead Payment Amount'
                        />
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
                  disabled={!form.formState.isDirty || isSubmitting}
                  type='submit'
                >
                  {isSubmitting && <LucideLoader2 className='animate-spin' />}
                  Create Lead
                </Button>
              </fieldset>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
