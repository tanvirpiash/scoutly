"use client";
import { PageTitle } from "@/components/layout/page-title";
import { brandVar, type BrandColor } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { trpcClient } from "@/trpc/client";
import { useQuery } from "@tanstack/react-query";
import { Loader } from "lucide-react";
import { HiOutlineBriefcase } from "react-icons/hi2";
import { RiGroupLine } from "react-icons/ri";
import { TbMoodEmpty } from "react-icons/tb";
import { Empty, EmptyContent, EmptyDescription } from "../ui/empty";

const taka = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatAmount = (value: string | number | null | undefined) => taka.format(Number(value ?? 0));

/** A ruled notebook card. */
function Sheet({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("rounded-xl border border-rule bg-paper", className)}>{children}</section>;
}

function CountCard({ label, value, note, icon: Icon }: { label: string; value: number; note: string; icon: React.ElementType }) {
  return (
    <Sheet className="relative overflow-hidden p-6">
      <div className="flex items-start justify-between">
        <p className="eyebrow">{label}</p>
        <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Icon size={20} />
        </span>
      </div>
      <p className="mt-3 font-display text-6xl font-medium leading-none tracking-tight text-brand-deep tabular-nums">
        {value.toLocaleString("en-IN")}
      </p>
      <p className="mt-3 text-sm text-muted-foreground">{note}</p>
      <span aria-hidden className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-brand-accent/70" />
    </Sheet>
  );
}

function Amount({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex flex-col gap-2 p-6">
      <p className="eyebrow">{label}</p>
      <p className="font-display text-3xl font-medium tracking-tight text-brand-deep tabular-nums">
        <span className="mr-1 align-top text-lg text-muted-foreground">৳</span>
        {value}
      </p>
      <p className="text-sm text-muted-foreground">{note}</p>
    </div>
  );
}

function Bar({ label, value, total, color }: { label: string; value: number; total: number; color: BrandColor }) {
  const share = total > 0 ? (value / total) * 100 : 0;
  return (
    <li className="grid grid-cols-[8rem_1fr_auto] items-center gap-4 py-3 border-b border-dashed border-rule last:border-0">
      <span className="flex items-center gap-2 text-sm text-foreground">
        <span className="size-2 rounded-full" style={{ background: brandVar(color) }} />
        {label}
      </span>
      <span className="h-2 overflow-hidden rounded-full bg-muted">
        <span
          className="block h-full rounded-full transition-[width] duration-500"
          style={{ width: `${share}%`, background: brandVar(color) }}
        />
      </span>
      <span className="w-24 text-right font-mono text-sm tabular-nums">
        <span className="font-semibold text-foreground">{value}</span>
        <span className="ml-2 text-muted-foreground">{Math.round(share)}%</span>
      </span>
    </li>
  );
}

const ClientPaymentDashboard = () => {
  const { data, isFetching } = useQuery({
    queryKey: ["DashboardData"],
    queryFn: () => trpcClient.dashboard.summary.query(),
  });

  if (isFetching) {
    return (
      <Empty>
        <EmptyContent>
          <Loader className="animate-spin text-brand" size={40} />
          <EmptyDescription>Opening the field log…</EmptyDescription>
        </EmptyContent>
      </Empty>
    );
  }

  if (!data) {
    return (
      <Empty>
        <EmptyContent>
          <TbMoodEmpty size={48} className="text-subtle" />
          <EmptyDescription>No dashboard data found.</EmptyDescription>
        </EmptyContent>
      </Empty>
    );
  }

  const d = data.data;
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="py-2">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
          <PageTitle eyebrow="Overview" title="Field log" />
          <p className="font-mono text-xs text-muted-foreground">{today}</p>
        </header>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <CountCard label="Media" value={d.total_media} note="Active scouts in the field" icon={RiGroupLine} />
          <CountCard label="Leads" value={d.total_leads} note="Referrals logged so far" icon={HiOutlineBriefcase} />
        </div>

        <Sheet>
          <div className="flex items-center justify-between border-b border-rule px-6 py-4">
            <h2 className="text-xl font-semibold">Ledger</h2>
            <p className="eyebrow">Amounts in BDT</p>
          </div>
          <div className="grid grid-cols-1 divide-y divide-rule md:grid-cols-3 md:divide-x md:divide-y-0">
            <Amount label="Payable" value={formatAmount(d.total_payable)} note="Regular payouts owed" />
            <Amount label="Already paid" value={formatAmount(d.already_spent)} note="Settled to date" />
            <Amount label="Bonus due" value={formatAmount(d.cumulative_bonus)} note="Cumulative bonus to be paid" />
          </div>
        </Sheet>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Sheet className="p-6 lg:col-span-3">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-xl font-semibold">Review status</h2>
              <p className="eyebrow">{d.total_leads} leads</p>
            </div>
            <ul>
              <Bar label="Pending" value={d.pending_leads} total={d.total_leads} color="neutral" />
              <Bar label="Verified" value={d.verified_leads} total={d.total_leads} color="brandAccent" />
              <Bar label="Rejected" value={d.rejected_leads} total={d.total_leads} color="danger" />
            </ul>
          </Sheet>
          <Sheet className="p-6 lg:col-span-2">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-xl font-semibold">Outcome</h2>
              <p className="eyebrow">{d.won_leads + d.lost_leads} closed</p>
            </div>
            <ul>
              <Bar label="Won" value={d.won_leads} total={d.won_leads + d.lost_leads} color="success" />
              <Bar label="Lost" value={d.lost_leads} total={d.won_leads + d.lost_leads} color="warning" />
            </ul>
          </Sheet>
        </div>
      </div>
    </div>
  );
};

export default ClientPaymentDashboard;
