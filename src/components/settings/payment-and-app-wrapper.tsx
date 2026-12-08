"use client";
import { trpcClient } from "@/trpc/client";

import { saveAppSettingsType } from "@/lib/schema/settings/app";
import { savePaymentSettingsType } from "@/lib/schema/settings/payment";
import { useQuery } from "@tanstack/react-query";
import { ViewTransition } from "react";
import AppSettingsForm from "./app";
import PaymentSettingsForm from "./payment";

export default function PaymentAndAppSettingsWrapper() {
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
  return (
    <>
      <div className="flex flex-col gap-6">
        <ViewTransition>
          {data && data.forPaymentSettings ? (
            <div>
              <PaymentSettingsForm paymentSettingsDefaultValue={data.forPaymentSettings} />
            </div>
          ) : null}
        </ViewTransition>
        <ViewTransition>
          {data && data.forAppSettings ? <AppSettingsForm appSettingsDefaultValue={data.forAppSettings} /> : null}
        </ViewTransition>
      </div>
    </>
  );
}
