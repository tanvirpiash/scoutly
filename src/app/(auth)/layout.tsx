import { BrandLogo } from "@/components/brand/logo";

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <section className="grid grid-cols-10 min-h-svh bg-brand-deep md:bg-white">
      <div className="hidden md:col-start-1 md:col-end-6 lg:col-start-1 lg:col-end-7 relative overflow-hidden bg-brand-deep md:flex items-center justify-center">
        {/* Coral signal glow behind the logo */}
        <div aria-hidden className="pointer-events-none absolute -left-1/4 top-1/4 size-[70vh] rounded-full bg-brand/25 blur-[120px]" />
        <BrandLogo tone="light" size="xl" tagline="Lead referrals & payouts for field scouts" />
        <div className="absolute left-0 bottom-0 w-[15vw]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/section-stripes.svg" alt="section-stripes" />
        </div>
      </div>
      <div className="col-start-1 -col-end-1 md:col-start-6 md:-col-end-1 lg:col-start-7 lg:-col-end-1 px-4 md:px-48 self-center md:bg-white md:h-full flex items-center justify-center">
        {children}
      </div>
    </section>
  );
}
