"use client";
import { trpcClient } from "@/trpc/client";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/brand/logo";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { AiOutlineMail } from "react-icons/ai";
import { IoLockOpenOutline } from "react-icons/io5";

import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";

import { registrationSchema, registrationType } from "@/lib/schema/registration";
import { User } from "lucide-react";
import Link from "next/link";

const ResitrationPage = () => {
  const router = useRouter();
  const form = useForm<registrationType>({
    resolver: valibotResolver(registrationSchema),
  });

  function onSubmit(data: registrationType) {
    trpcClient.auth.register.mutate(data)
      .then(() => {
        toast.success("Account created. Please sign in.");
        router.push("/login");
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message || "Something went wrong. Please try again.");
      });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="pt-12 pb-24 px-6 bg-white flex flex-col gap-4">
        <BrandLogo className="mx-auto md:hidden" />
        <fieldset className="mb-11">
          <h2 className="text-[#333333] text-2xl font-semibold text-center md:text-left mb-2.5">Hello!</h2>
          <p className="text-[#333333] text-base font-normal text-center md:text-left">Create Your Account</p>
        </fieldset>
        <>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="flex flex-col w-full">
                <FormControl>
                  <fieldset className="group flex items-center justify-start gap-2 px-7 py-5 rounded-4xl border border-[#979797] focus-within:border-[#38AACF]">
                    <label htmlFor="name">
                      <User className="group-focus:text-[#38AACF] text-[#979797]" />
                    </label>
                    <input {...field} type="text" className="border-none outline-none" placeholder="Name" />
                  </fieldset>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
        <>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="flex flex-col w-full">
                <FormControl>
                  <fieldset className="group flex items-center justify-start gap-2 px-7 py-5 rounded-4xl border border-[#979797] focus-within:border-[#38AACF]">
                    <label htmlFor="email">
                      <AiOutlineMail className="group-focus:text-[#38AACF] text-[#979797]" />
                    </label>
                    <input {...field} type="email" className="border-none outline-none" placeholder="Email" />
                  </fieldset>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
        <>
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="flex flex-col w-full">
                <FormControl>
                  <fieldset className="group flex items-center justify-start gap-2 px-7 py-5 rounded-4xl border border-[#979797] focus-within:border-[#38AACF] mb-4">
                    <label htmlFor="password">
                      <IoLockOpenOutline className="group-focus:text-[#38AACF] text-[#979797]" />
                    </label>
                    <input {...field} type="password" className="border-none outline-none" placeholder="Password" />
                  </fieldset>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
        <>
          <FormField
            control={form.control}
            name="confirm_password"
            render={({ field }) => (
              <FormItem className="flex flex-col w-full">
                <FormControl>
                  <fieldset className="group flex items-center justify-start gap-2 px-7 py-5 rounded-4xl border border-[#979797] focus-within:border-[#38AACF] mb-4">
                    <label htmlFor="confirm_password">
                      <IoLockOpenOutline className="group-focus:text-[#38AACF] text-[#979797]" />
                    </label>
                    <input {...field} type="password" className="border-none outline-none" placeholder="Password" />
                  </fieldset>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
        <button
          className="bg-linear-to-r from-[#005A76] to-[#00A0D1] rounded-4xl text-white font-semibold text-lg py-4 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer hover:opacity-80 transition-colors duration-300"
          disabled={!form.formState.isValid}
          type="submit"
        >
          Register
        </button>
        <p className="text-center">
          Already have an account?{" "}
          <Link className="text-primary font-bold" href="/login">
            Log in
          </Link>
        </p>
      </form>
    </Form>
  );
};

export default ResitrationPage;
