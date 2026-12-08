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
      <form onSubmit={form.handleSubmit(onSubmit)} className="py-12 flex flex-col gap-4">
        <BrandLogo className="mx-auto mb-6 md:hidden" />
        <fieldset className="mb-8">
          <p className="eyebrow text-center md:text-left mb-3">Sign in</p>
          <h2 className="text-4xl font-semibold text-center md:text-left mb-2">Welcome back</h2>
          <p className="text-muted-foreground text-base text-center md:text-left">Sign in to look after your scouts, leads and payouts.</p>
        </fieldset>
        <>
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem className="flex flex-col w-full">
                <FormControl>
                  <fieldset className="group flex items-center justify-start gap-3 px-4 py-3.5 rounded-lg border border-input bg-paper transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/15">
                    <label htmlFor="identifier">
                      <AiOutlineMail className="text-subtle group-focus-within:text-brand transition-colors" />
                    </label>
                    <input {...field} type="text" className="w-full bg-transparent border-none outline-none placeholder:text-subtle" placeholder="Email" />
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
        <button
          className="bg-brand hover:bg-brand-strong rounded-lg text-brand-foreground font-semibold text-base h-12 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer transition-colors duration-200"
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
              className="w-full rounded-lg border border-brand-accent/60 bg-brand-accent/10 h-12 text-base font-semibold text-[color-mix(in_oklch,var(--brand-accent)_75%,var(--brand-deep))] transition-colors duration-200 hover:bg-brand-accent/20 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {pending ? "Opening..." : "Try the demo"}
            </button>
            <p className="text-center text-xs text-muted-foreground">
              Signs you in as a demo admin with sample data. Changes are reset every night.
            </p>
          </div>
        )}
        {/* <p className="text-center">
          Don’t have an account?{" "}
          <Link className="text-brand font-semibold underline decoration-brand-accent decoration-2 underline-offset-4" href="/registration">
            Sign Up
          </Link>
        </p> */}
      </form>
    </Form>
  );
};

export default LoginPage;
