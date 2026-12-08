"use client";
import { BrandLogo } from "@/components/brand/logo";

import { authClient } from "@/lib/auth-client";
import { trpcClient } from "@/trpc/client";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { AiOutlineMail } from "react-icons/ai";
import { IoLockOpenOutline } from "react-icons/io5";

import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";

import { LoginSchema } from "@/lib/schema/login";
import { InferInput } from "valibot";

const LoginPage = () => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { data: demoAvailable } = useQuery({
    queryKey: ["DemoAvailable"],
    queryFn: () => trpcClient.auth.demoAvailable.query(),
    staleTime: Infinity,
  });
  const form = useForm<InferInput<typeof LoginSchema>>({
    resolver: valibotResolver(LoginSchema),
  });

  /** Sign in through Better Auth (sets the session cookie), then load the panel. */
  const signIn = (email: string, password: string) =>
    startTransition(async () => {
      const { error } = await authClient.signIn.email({ email, password });
      if (error) {
        toast.error(error.status === 401 ? "Invalid credentials" : error.message || "Could not sign in.");
        return;
      }
      router.replace("/");
      router.refresh();
    });

  const tryDemo = () =>
    startTransition(async () => {
      try {
        const demo = await trpcClient.auth.prepareDemo.mutate();
        signIn(demo.email, demo.password);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not start the demo.");
      }
    });

  function onSubmit(data: InferInput<typeof LoginSchema>) {
    signIn(data.identifier, data.password);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="pt-12 pb-24 px-6 bg-white flex flex-col gap-4">
        <BrandLogo className="mx-auto md:hidden" />
        <fieldset className="mb-11">
          <h2 className="text-[#333333] text-2xl font-semibold text-center md:text-left mb-2.5">Hello Again!</h2>
          <p className="text-[#333333] text-base font-normal text-center md:text-left">Welcome Back</p>
        </fieldset>
        <>
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem className="flex flex-col w-full">
                <FormControl>
                  <fieldset className="group flex items-center justify-start gap-2 px-7 py-5 rounded-4xl border border-[#979797] focus-within:border-[#38AACF]">
                    <label htmlFor="identifier">
                      <AiOutlineMail className="group-focus:text-[#38AACF] text-[#979797]" />
                    </label>
                    <input {...field} type="text" className="border-none outline-none" placeholder="Email" />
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
        <button
          className="bg-linear-to-r from-[#005A76] to-[#00A0D1] rounded-4xl text-white font-semibold text-lg py-4 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer hover:opacity-80 transition-colors duration-300"
          disabled={!form.formState.isValid || pending}
          type="submit"
        >
          Login
        </button>
        {demoAvailable && (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={tryDemo}
              disabled={pending}
              className="w-full rounded-4xl border-2 border-[#00A0D1] py-3.5 text-lg font-semibold text-[#005A76] transition-colors duration-300 hover:bg-[#00A0D1]/10 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {pending ? "Opening..." : "Try the demo"}
            </button>
            <p className="text-center text-xs text-[#6b7280]">
              Signs you in as a demo admin with sample data. Changes are reset every night.
            </p>
          </div>
        )}
        {/* <p className="text-center">
          Don’t have an account?{" "}
          <Link className="text-primary font-bold" href="/registration">
            Sign Up
          </Link>
        </p> */}
      </form>
    </Form>
  );
};

export default LoginPage;
