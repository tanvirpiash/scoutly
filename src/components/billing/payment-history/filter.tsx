"use client";

import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Filter } from "lucide-react";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

import { DateRangePicker } from "@/components/date-range-picker";
import { Label } from "@/components/ui/label";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { paymentHistoryFilterSchema, paymentHistoryFilterType } from "@/lib/schema/billing/payment-history/filter";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dispatch, SetStateAction } from "react";

const paymentTypes = [
  { value: "all", label: "All" },
  { value: "cash", label: "Cash" },
  { value: "regular", label: "Regular" },
  { value: "bonus", label: "Bonus" },
];

export default function FilterPaymentHistoryForm({
  historyFilter,
  setHistoryFilter,
}: {
  historyFilter: paymentHistoryFilterType;
  setHistoryFilter: Dispatch<SetStateAction<paymentHistoryFilterType>>;
}) {
  const form = useForm<paymentHistoryFilterType>({
    resolver: valibotResolver(paymentHistoryFilterSchema),
    defaultValues: {
      paymentType: historyFilter.paymentType,
      dateRange: historyFilter.dateRange,
    },
  });

  function onSubmit(data: paymentHistoryFilterType) {
    setHistoryFilter(data);
  }
  return (
    <Popover>
      <PopoverTrigger render={<Button className='relative' type='button' variant='filter' />}>
        <Filter />
        Filter
      </PopoverTrigger>
      <PopoverContent align='end' className='w-fit p-4'>
        <Label>
          <div className='flex items-center justify-start'>
            <Filter className='mr-2 h-4 w-4' />
            Filter Payment History
          </div>
        </Label>
        <div className='border-b-2 mb-4 pb-3' />
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4 max-w-max'>
            <fieldset className='flex items-center justify-between gap-6 max-md:flex-wrap'>
              <FormField
                control={form.control}
                name='paymentType'
                render={({ field }) => (
                  <FormItem className='flex flex-col w-full md:max-w-1/2'>
                    <FormLabel>Payment Type</FormLabel>
                    <FormControl>
                      <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className='min-w-[120px]'>
                          <SelectValue placeholder='Select' />
                        </SelectTrigger>
                        <SelectContent alignItemWithTrigger>
                          {paymentTypes.map((paymentType) => (
                            <SelectItem key={paymentType.value} value={paymentType.value}>
                              {paymentType.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='dateRange'
                render={({ field }) => (
                  <FormItem className=''>
                    <FormLabel>Transaction Date Range</FormLabel>
                    <FormControl>
                      <DateRangePicker
                        onUpdate={(values) => field.onChange([values.range.from, values.range.to])}
                        initialDateFrom={field.value[0]}
                        initialDateTo={field.value[1]}
                        align='start'
                        locale='en-GB'
                        showCompare={false}
                      />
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
