"use client";
import { trpcClient } from "@/trpc/client";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { saveAppSettingsSchema, saveAppSettingsType } from "@/lib/schema/settings/app";
import { valibotResolver } from "@hookform/resolvers/valibot";
import { useQueryClient } from "@tanstack/react-query";
import { LucideLoader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Editor } from "../blocks/editor-x/editor";

export default function AppSettingsForm({ appSettingsDefaultValue }: { appSettingsDefaultValue: saveAppSettingsType }) {
  const queryClient = useQueryClient();
  const [isSubmitting, setSubmitState] = useState(false);
  const form = useForm<saveAppSettingsType>({
    resolver: valibotResolver(saveAppSettingsSchema),
    defaultValues: {
      ...appSettingsDefaultValue,
    },
  });

  function onSubmit(data: saveAppSettingsType) {
    setSubmitState(true);
    trpcClient.settings.saveApp.mutate(data)
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        if (!invalidateQueryAcrossTabs(["ViewAllSettings"])) {
          queryClient.invalidateQueries({ queryKey: ["ViewAllSettings"] });
        }

        toast.success(res.message);
        form.reset(data);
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
        <h2 className="flex items-center justify-start text-lg font-semibold">App Settings</h2>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <fieldset className="flex items-center justify-between gap-6 max-md:flex-wrap">
            <FormField
              control={form.control}
              name="contact_number"
              render={({ field }) => (
                <FormItem className="flex flex-col w-full md:w-1/2">
                  <FormLabel>
                    Contact Number <span className="text-red-800">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} type="text" placeholder="+8801|" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="whatsapp_number"
              render={({ field }) => (
                <FormItem className="flex flex-col w-full md:w-1/2">
                  <FormLabel>
                    WhatsApp Number <span className="text-red-800">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} type="text" placeholder="+8801|" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </fieldset>

          <fieldset className="flex items-center justify-between gap-6 max-md:flex-wrap">
            <FormField
              control={form.control}
              name="conditions"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>
                    Terms & Conditions <span className="text-red-800">*</span>
                  </FormLabel>
                  <FormControl>
                    <div className="max-w-sm md:max-w-[calc(672px-48px)]">
                      <Editor defaultHtml={field.value} onChange={field.onChange} />
                    </div>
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
