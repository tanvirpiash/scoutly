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
      <form onSubmit={form.handleSubmit(onSubmit)} className="py-12 flex flex-col gap-4">
        <BrandLogo className="mx-auto mb-6 md:hidden" />
        <fieldset className="mb-8">
          <p className="eyebrow text-center md:text-left mb-3">New account</p>
          <h2 className="text-4xl font-semibold text-center md:text-left mb-2">Hello there</h2>
          <p className="text-muted-foreground text-base text-center md:text-left">Create your admin account.</p>
        </fieldset>
        <>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="flex flex-col w-full">
                <FormControl>
                  <fieldset className="group flex items-center justify-start gap-3 px-4 py-3.5 rounded-lg border border-input bg-paper transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/15">
                    <label htmlFor="name">
                      <User className="text-subtle group-focus-within:text-brand transition-colors" />
                    </label>
                    <input {...field} type="text" className="w-full bg-transparent border-none outline-none placeholder:text-subtle" placeholder="Name" />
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
                  <fieldset className="group flex items-center justify-start gap-3 px-4 py-3.5 rounded-lg border border-input bg-paper transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/15">
                    <label htmlFor="email">
                      <AiOutlineMail className="text-subtle group-focus-within:text-brand transition-colors" />
                    </label>
                    <input {...field} type="email" className="w-full bg-transparent border-none outline-none placeholder:text-subtle" placeholder="Email" />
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
                  <fieldset className="group flex items-center justify-start gap-3 px-4 py-3.5 rounded-lg border border-input bg-paper transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/15 mb-4">
                    <label htmlFor="password">
                      <IoLockOpenOutline className="text-subtle group-focus-within:text-brand transition-colors" />
                    </label>
                    <input {...field} type="password" className="w-full bg-transparent border-none outline-none placeholder:text-subtle" placeholder="Password" />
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
                  <fieldset className="group flex items-center justify-start gap-3 px-4 py-3.5 rounded-lg border border-input bg-paper transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/15 mb-4">
                    <label htmlFor="confirm_password">
                      <IoLockOpenOutline className="text-subtle group-focus-within:text-brand transition-colors" />
                    </label>
                    <input {...field} type="password" className="w-full bg-transparent border-none outline-none placeholder:text-subtle" placeholder="Password" />
                  </fieldset>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
        <button
          className="bg-brand hover:bg-brand-strong rounded-lg text-brand-foreground font-semibold text-base h-12 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer transition-colors duration-200"
          disabled={!form.formState.isValid}
          type="submit"
        >
          Register
        </button>
        <p className="text-center">
          Already have an account?{" "}
          <Link className="text-brand font-semibold underline decoration-brand-accent decoration-2 underline-offset-4" href="/login">
            Log in
          </Link>
        </p>
      </form>
    </Form>
  );
};

export default ResitrationPage;
