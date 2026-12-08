"use client";
import { trpcClient } from "@/trpc/client";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import { savePaymentSettingsSchema, savePaymentSettingsType } from "@/lib/schema/settings/payment";

import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

export default function PaymentSettingsForm({
  paymentSettingsDefaultValue,
}: {
  paymentSettingsDefaultValue: savePaymentSettingsType;
}) {
  const queryClient = useQueryClient();
  const [isSubmitting, setSubmitState] = useState(false);
  const form = useForm<savePaymentSettingsType>({
    resolver: valibotResolver(savePaymentSettingsSchema),
    defaultValues: { ...paymentSettingsDefaultValue },
  });

  function onSubmit(data: savePaymentSettingsType) {
    setSubmitState(true);
    trpcClient.settings.savePayment.mutate(data)
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }

        if (!invalidateQueryAcrossTabs(["ViewAllSettings"])) {
          queryClient.invalidateQueries({ queryKey: ["ViewAllSettings"] });
        }

        toast.success(res.message);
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
    <div className="max-w-2xl shadow-[0px_10px_30px_0px] shadow-brand/5 rounded-xl p-6">
      <div className="mb-8">
        <h2 className="flex items-center justify-start text-lg font-semibold">Payment Settings</h2>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <fieldset className="flex items-center justify-between gap-6 max-md:flex-wrap">
            <FormField
              control={form.control}
              name="bonus_payment_cycle"
              render={({ field }) => (
                <FormItem className="flex flex-col w-full md:w-1/2">
                  <FormLabel className="gap-0.5">
                    Bonus Payment Cycle <span className="text-red-800">*</span>
                  </FormLabel>
                  <Select {...field} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-auto">
                        <SelectValue placeholder="Select Bonus Payment Cycle" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="month">Month</SelectItem>
                      <SelectItem value="year">Year</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bonus_payment_tenure"
              render={({ field }) => (
                <FormItem className="flex flex-col w-full md:w-1/2">
                  <FormLabel className="gap-0.5">
                    Bonus Payment Tenure <span className="text-red-800">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="number"
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      className="w-auto"
                      placeholder="Payment Tenure"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </fieldset>
          <fieldset className="flex items-center justify-between gap-6 max-md:flex-wrap">
            <FormField
              control={form.control}
              name="lead_referral_payment"
              render={({ field }) => (
                <FormItem className="flex flex-col w-full">
                  <FormLabel className="gap-0.5">
                    Lead Referal Payment (BDT) <span className="text-red-800">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} className="w-auto" placeholder="Referal Payment" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </fieldset>
          <fieldset className="flex items-center justify-between gap-6 max-md:flex-wrap">
            <FormField
              control={form.control}
              name="lead_payment_tenure"
              render={({ field }) => (
                <FormItem className="flex flex-col w-full md:w-1/2">
                  <FormLabel className="gap-0.5">
                    Regular Payment Cycle <span className="text-red-800">*</span>
                  </FormLabel>
                  <FormControl>
                    <RadioGroup {...field} onValueChange={field.onChange}>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="Monthly" id="r1" />
                        <Label htmlFor="r1">Monthly</Label>
                      </div>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="Weekly" id="r2" />
                        <Label htmlFor="r2">Weekly</Label>
                      </div>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="Quarterly" id="r3" />
                        <Label htmlFor="r3">Quarterly</Label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </fieldset>

          <fieldset className="flex items-center justify-end gap-2">
            <Button
              className="flex items-center gap-3"
              disabled={!(form.formState.isValid && form.formState.isDirty) || isSubmitting}
              type="submit"
            >
              {isSubmitting && <LucideLoader2 className="animate-spin" />}
              Save
            </Button>
          </fieldset>
        </form>
      </Form>
    </div>
  );
}
