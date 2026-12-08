import { cn } from "@/lib/utils";

/** Scoutly mark: a map pin with a house (field scouts referring property leads). */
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
    sm: { mark: "size-8 rounded-[9px]", text: "text-xl", gap: "gap-2", tag: "text-xs" },
    md: { mark: "size-11 rounded-xl", text: "text-3xl", gap: "gap-3", tag: "text-sm" },
    xl: { mark: "size-20 md:size-24 rounded-3xl", text: "text-5xl md:text-6xl", gap: "gap-5", tag: "text-base md:text-lg" },
  }[size];
  return (
    <div className={cn("flex items-center", s.gap, className)}>
      <LogoMark className={s.mark} />
      <div className='flex flex-col'>
        <span
          className={cn(
            "font-bold leading-none tracking-tight",
            s.text,
            tone === "light" ? "text-white" : "text-[#005A76]",
          )}
        >
          Scoutly
        </span>
        {tagline && (
          <span className={cn("mt-1.5", s.tag, tone === "light" ? "text-white/75" : "text-muted-foreground")}>
            {tagline}
          </span>
        )}
      </div>
    </div>
  );
}
