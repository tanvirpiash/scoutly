import { BrandLogo } from "@/components/brand/logo";

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <section className="grid grid-cols-10 min-h-svh bg-linear-to-b from-[#0097C5] via-[#004D63] to-[#0A323F] md:bg-white">
      <div className="hidden md:col-start-1 md:col-end-6 lg:col-start-1 lg:col-end-7 relative bg-linear-to-b from-[#0097C5] via-[#004D63] to-[#0A323F] md:flex items-center justify-center">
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
