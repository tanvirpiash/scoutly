// app/components/email-input-inline.tsx
"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type EmailInputProps = {
  value?: string[];
  onChange?: (emails: string[]) => void;
  placeholder?: string;
  className?: string;
};

export function EmailInput({
  value = [],
  onChange,
  placeholder = "Type an e-mail, press , or ↵",
  className,
}: EmailInputProps) {
  const [emails, setEmails] = React.useState<string[]>(value);
  const [draft, setDraft] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Sync internal state with value prop, but only if different
  const prevEmailsRef = React.useRef<string[]>(emails);
  React.useEffect(() => {
    if (
      value.length !== prevEmailsRef.current.length ||
      value.some((v, i) => v !== prevEmailsRef.current[i])
    ) {
      setEmails(value);
      prevEmailsRef.current = value;
    }
     
  }, [value]);

  /* ── helpers ─────────────────────────────────────────────── */
  const isValidEmail = (s: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

  const publish = (next: string[]) => {
    const unique = Array.from(new Set(next.map(e => e.trim().toLowerCase())));
    setEmails(unique);
    onChange?.(unique);
  };

  const commitDraft = () => {
    const candidate = draft.trim().replace(/,$/, "");
    if (candidate && isValidEmail(candidate)) publish([...emails, candidate]);
    setDraft("");
  };

  const removeAt = (idx: number) => publish(emails.filter((_, i) => i !== idx));

  /* ── event handlers ───────────────────────────────────────── */
  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === "," || e.key === "Enter") {
      e.preventDefault();
      commitDraft();
    } else if (e.key === "Backspace" && draft === "" && emails.length) {
      removeAt(emails.length - 1);
    }
  };

  /* ── render ───────────────────────────────────────────────── */
  return (
    <div
      // copy shadcn <Input> chrome so everything sits in one box
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-md border border-input " +
          "bg-background px-3 py-1 text-sm ring-offset-background " +
          "focus-within:ring-2 focus-within:ring-ring",
        className
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {emails.map((email, i) => (
        <Badge
          key={email}
          variant='secondary'
          className='inline-flex items-center gap-1 pr-1'
        >
          {email}
          <button
            type='button'
            aria-label={`Remove ${email}`}
            onClick={() => removeAt(i)}
            className='rounded-full p-0.5 hover:bg-muted/60 focus-visible:outline-none'
          >
            <X className='h-3 w-3' />
          </button>
        </Badge>
      ))}

      {/* 100 % shadcn Input — just borderless & transparent */}
      <Input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={emails.length === 0 ? placeholder : ""}
        className='flex-1 border-0 bg-transparent p-0 focus-visible:ring-0 shadow-none placeholder:text-muted-foreground focus-visible:outline-none'
      />
    </div>
  );
}
