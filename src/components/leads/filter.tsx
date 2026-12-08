"use client";

import { Filter } from "lucide-react";
import { DropdownMenuSeparator } from "../ui/dropdown-menu";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

import { filterLeadSchema, filterLeadType } from "@/lib/schema/leads/filter";
import { Dispatch, SetStateAction } from "react";
import { Badge } from "../ui/badge";
import { Label } from "../ui/label";
import { MultiSelect } from "../ui/multi-select";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

const resultsList = [
  { value: "Pending", label: "Pending" },
  { value: "Won", label: "Won" },
  { value: "Lost", label: "Lost" },
];

const typesList = [
  { value: "Buyer", label: "Buyer" },
  { value: "Seller", label: "Seller" },
  { value: "Tenant", label: "Tenant" },
  { value: "Landlord", label: "Landlord" },
];

const statusesList = [
  { value: "Pending", label: "Pending" },
  { value: "Verified", label: "Verified" },
  { value: "Rejected", label: "Rejected" },
];

const paymentStatuses = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Unpaid" },
];

export default function LeadFilterForm({
  columnFilters,
  setColumnFilters,
}: {
  columnFilters: filterLeadType;
  setColumnFilters: Dispatch<SetStateAction<filterLeadType>>;
}) {
  const form = useForm<filterLeadType>({
    resolver: valibotResolver(filterLeadSchema),
  });

  function onSubmit(data: filterLeadType) {
    setColumnFilters(data);
  }

  return (
    <Popover>
      <PopoverTrigger render={<Button className='relative' type='button' variant='filter' />}>
        <Filter />
        Filter
        {Object.values(columnFilters).filter((e) => e?.length > 0).length > 0 && (
          <Badge className='absolute -top-2 -right-2 h-4 min-w-4 rounded-full px-1 font-mono tabular-nums text-xs'>
            {Object.values(columnFilters).filter((e) => e?.length > 0).length}
          </Badge>
        )}
      </PopoverTrigger>
      <PopoverContent align='end' className='w-fit p-4'>
        <Label>
          <div className='flex items-center justify-start'>
            <Filter className='mr-2 h-4 w-4' />
            Filter Leads
          </div>
        </Label>
        <div className='border-b-2 mb-4 pb-3' />
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4 max-w-max'>
            <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
              <FormField
                control={form.control}
                name='result'
                render={({ field }) => (
                  <FormItem className='flex flex-col w-full md:max-w-1/2'>
                    <FormLabel>Select Lead Results</FormLabel>
                    <FormControl>
                      <MultiSelect
                        options={resultsList}
                        defaultValue={field.value}
                        onValueChange={(value) => {
                          field.onChange(value.length === 0 ? undefined : value);
                        }}
                        responsive={true}
                        searchable={true}
                        placeholder='Choose Results...'
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='type'
                render={({ field }) => (
                  <FormItem className='flex flex-col w-full md:max-w-1/2'>
                    <FormLabel>Select Lead Types</FormLabel>
                    <FormControl>
                      <MultiSelect
                        options={typesList}
                        defaultValue={field.value}
                        onValueChange={(value) => {
                          field.onChange(value.length === 0 ? undefined : value);
                        }}
                        responsive={true}
                        searchable={true}
                        placeholder='Choose Types...'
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
                name='status'
                render={({ field }) => (
                  <FormItem className='flex flex-col w-full md:max-w-1/2'>
                    <FormLabel>Select Lead Statuses</FormLabel>
                    <FormControl>
                      <MultiSelect
                        options={statusesList}
                        defaultValue={field.value}
                        onValueChange={(value) => {
                          field.onChange(value.length === 0 ? undefined : value);
                        }}
                        responsive={true}
                        searchable={true}
                        placeholder='Choose Statuses...'
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='paymentStatus'
                render={({ field }) => (
                  <FormItem className='flex flex-col w-full md:max-w-1/2'>
                    <FormLabel>Payment Status</FormLabel>
                    <FormControl>
                      <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className='min-w-[120px] w-full'>
                          <SelectValue placeholder='Select' />
                        </SelectTrigger>
                        <SelectContent alignItemWithTrigger>
                          <>
                            {paymentStatuses.map((paymentStatus) => (
                              <SelectItem key={paymentStatus.value} value={paymentStatus.value}>
                                {paymentStatus.label}
                              </SelectItem>
                            ))}
                          </>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </fieldset>
            <DropdownMenuSeparator className='mb-4' />
            <fieldset className='flex items-center justify-start gap-2'>
              <Button className='flex items-center gap-3' type='submit'>
                Search
              </Button>
              <PopoverClose render={<Button variant='outline' type='button' />}>Cancel</PopoverClose>
            </fieldset>
          </form>
        </Form>
      </PopoverContent>
    </Popover>
  );
}
