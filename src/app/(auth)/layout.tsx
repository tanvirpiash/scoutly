import { BrandLogo } from "@/components/brand/logo";

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <section className="grid grid-cols-10 min-h-svh bg-surface">
      {/* Forest cover of the field journal: contour map, mark, and a ruled colophon. */}
      <div className="hidden md:col-start-1 md:col-end-6 lg:col-start-1 lg:col-end-7 relative overflow-hidden bg-brand md:flex flex-col justify-between p-12 lg:p-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[url(/contours.svg)] bg-no-repeat bg-[length:max(110%,900px)] bg-[position:70%_30%] opacity-25"
        />
        <p className="eyebrow relative text-chrome-foreground/60">Admin panel</p>
        <div className="relative">
          <BrandLogo tone="light" size="xl" />
          <p className="mt-6 max-w-md font-display text-2xl leading-snug text-chrome-foreground/85 [font-variation-settings:'SOFT'_100]">
            Lead referrals &amp; payouts for field scouts, kept like a well-ruled notebook.
          </p>
        </div>
        <div className="relative flex items-center gap-4 border-t border-chrome-foreground/15 pt-5">
          <span className="h-1 w-10 rounded-full bg-brand-accent" />
          <p className="eyebrow text-chrome-foreground/60">Scouts · Leads · Payouts</p>
        </div>
      </div>
      <div className="col-start-1 -col-end-1 md:col-start-6 md:-col-end-1 lg:col-start-7 lg:-col-end-1 px-4 md:px-12 lg:px-20 flex items-center justify-center">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </section>
  );
}
