import { cn } from "@/lib/utils";

/** Page title in the Field Journal style: a mono "field label" above a serif title. */
export function PageTitle({ eyebrow, title, className }: { eyebrow: string; title: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <p className="eyebrow flex items-center gap-2">
        <span aria-hidden className="h-px w-5 bg-brand-accent" />
        {eyebrow}
      </p>
      <h1 className="text-3xl md:text-[2.15rem] leading-tight">{title}</h1>
    </div>
  );
}
