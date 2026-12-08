import { cn } from "@/lib/utils";

/** Scoutly mark: a flag planted on a summit (the scout's find). */
export function LogoMark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src='/logo.svg' alt='' aria-hidden className={cn("size-8 shrink-0", className)} />;
}

/**
 * Mark + "Scoutly" wordmark. The wordmark is live text in the app font (crisp at any size, no
 * image to download). `tone="light"` for dark backgrounds.
 */
export function BrandLogo({
  tone = "dark",
  size = "md",
  tagline,
  className,
}: {
  tone?: "dark" | "light";
  size?: "sm" | "md" | "xl";
  tagline?: string;
  className?: string;
}) {
  const s = {
    sm: { mark: "size-8", text: "text-[1.4rem]", gap: "gap-2.5", tag: "text-xs" },
    md: { mark: "size-11", text: "text-[2rem]", gap: "gap-3", tag: "text-sm" },
    xl: { mark: "size-20 md:size-24", text: "text-6xl md:text-7xl", gap: "gap-5", tag: "text-base md:text-lg" },
  }[size];
  return (
    <div className={cn("flex items-center", s.gap, className)}>
      <LogoMark className={s.mark} />
      <div className='flex flex-col'>
        <span
          className={cn(
            "font-display font-semibold leading-none tracking-tight [font-variation-settings:'SOFT'_100,'WONK'_1]",
            s.text,
            tone === "light" ? "text-chrome-foreground" : "text-brand",
          )}
        >
          Scoutly
        </span>
        {tagline && (
          <span className={cn("mt-1.5", s.tag, tone === "light" ? "text-chrome-foreground/75" : "text-muted-foreground")}>
            {tagline}
          </span>
        )}
      </div>
    </div>
  );
}
