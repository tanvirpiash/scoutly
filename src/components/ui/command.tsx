"use client"

import * as React from "react"
import { SearchIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

/**
 * Command list (menu of selectable items) without a third-party library.
 *
 * It renders the listbox markup and handles keyboard navigation: Arrow Up/Down, Home/End move the
 * highlight over enabled items, Enter selects. It does not filter: callers pass the items to show
 * (the multi-select filters its options; the editor's typeahead menus get filtered options from
 * Lexical and manage their own highlight).
 */
const CommandContext = React.createContext<{
  highlighted: string | null
  setHighlighted: (id: string | null) => void
} | null>(null)

const ITEM_SELECTOR = '[data-slot="command-item"]:not([data-disabled="true"])'

function Command({
  className,
  onKeyDown,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const [highlighted, setHighlighted] = React.useState<string | null>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? [])
    if (!items.length) return
    const current = items.findIndex((el) => el.id === highlighted)

    let next: number | null = null
    if (event.key === "ArrowDown") next = current < 0 ? 0 : (current + 1) % items.length
    else if (event.key === "ArrowUp") next = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = items.length - 1
    else if (event.key === "Enter" && current >= 0) {
      event.preventDefault()
      items[current].click()
      return
    }
    if (next === null) return
    event.preventDefault()
    setHighlighted(items[next].id)
    items[next].scrollIntoView({ block: "nearest" })
  }

  return (
    <CommandContext.Provider value={{ highlighted, setHighlighted }}>
      <div
        ref={rootRef}
        data-slot="command"
        onKeyDown={handleKeyDown}
        className={cn(
          "bg-popover text-popover-foreground flex h-full w-full flex-col overflow-hidden rounded-md",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </CommandContext.Provider>
  )
}

function CommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  showCloseButton = true,
  ...props
}: Omit<React.ComponentProps<typeof Dialog>, "children"> & {
  children?: React.ReactNode
  title?: string
  description?: string
  className?: string
  showCloseButton?: boolean
}) {
  return (
    <Dialog {...props}>
      <DialogHeader className="sr-only">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogContent
        className={cn("overflow-hidden p-0", className)}
        showCloseButton={showCloseButton}
      >
        <Command className="**:data-[slot=command-group-heading]:text-muted-foreground **:data-[slot=command-input-wrapper]:h-12 **:data-[slot=command-group-heading]:px-2 **:data-[slot=command-group-heading]:font-medium **:data-[slot=command-group]:px-2 **:data-[slot=command-input]:h-12 **:data-[slot=command-item]:px-2 **:data-[slot=command-item]:py-3">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  )
}

function CommandInput({
  className,
  onValueChange,
  onChange,
  ...props
}: Omit<React.ComponentProps<"input">, "value"> & {
  value?: string
  onValueChange?: (value: string) => void
}) {
  return (
    <div
      data-slot="command-input-wrapper"
      className="flex h-9 items-center gap-2 border-b px-3"
    >
      <SearchIcon className="size-4 shrink-0 opacity-50" />
      <input
        data-slot="command-input"
        type="text"
        role="combobox"
        aria-expanded
        autoComplete="off"
        className={cn(
          "placeholder:text-muted-foreground flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        onChange={(event) => {
          onChange?.(event)
          onValueChange?.(event.target.value)
        }}
        {...props}
      />
    </div>
  )
}

function CommandList({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="command-list"
      role="listbox"
      className={cn(
        "group/command-list max-h-[300px] scroll-py-1 overflow-x-hidden overflow-y-auto",
        className
      )}
      {...props}
    />
  )
}

/** Shown only while the list has no items, ignoring `forceMount` ones (pure CSS, no counting). */
function CommandEmpty({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="command-empty"
      role="presentation"
      className={cn(
        "py-6 text-center text-sm group-has-[[data-slot=command-item]:not([data-force-mount])]/command-list:hidden",
        className
      )}
      {...props}
    />
  )
}

function CommandGroup({
  className,
  heading,
  children,
  ...props
}: React.ComponentProps<"div"> & { heading?: React.ReactNode }) {
  const headingId = React.useId()
  return (
    <div
      data-slot="command-group"
      role="group"
      aria-labelledby={heading ? headingId : undefined}
      className={cn("text-foreground overflow-hidden p-1", className)}
      {...props}
    >
      {heading && (
        <div
          id={headingId}
          data-slot="command-group-heading"
          className="text-muted-foreground px-2 py-1.5 text-xs font-medium"
        >
          {heading}
        </div>
      )}
      {children}
    </div>
  )
}

function CommandSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="command-separator"
      role="separator"
      className={cn("bg-border -mx-1 h-px", className)}
      {...props}
    />
  )
}

function CommandItem({
  className,
  onSelect,
  disabled,
  value,
  forceMount,
  onClick,
  onPointerMove,
  ...props
}: Omit<React.ComponentProps<"div">, "onSelect"> & {
  /** Called on click, or Enter while highlighted. */
  onSelect?: (value: string) => void
  disabled?: boolean
  value?: string
  /** Always-present action (e.g. "Close") that shouldn't count as a result for CommandEmpty. */
  forceMount?: boolean
}) {
  const ctx = React.useContext(CommandContext)
  const id = React.useId()
  const selected = ctx?.highlighted === id
  return (
    <div
      id={id}
      data-slot="command-item"
      role="option"
      aria-selected={props["aria-selected"] ?? selected}
      aria-disabled={disabled || undefined}
      data-selected={selected || undefined}
      data-disabled={disabled || undefined}
      data-value={value}
      data-force-mount={forceMount || undefined}
      className={cn(
        "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground hover:bg-accent/60 [&_svg:not([class*='text-'])]:text-muted-foreground relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      onPointerMove={(event) => {
        onPointerMove?.(event)
        if (!disabled && !selected) ctx?.setHighlighted(id)
      }}
      onClick={(event) => {
        onClick?.(event)
        if (!disabled) onSelect?.(value ?? "")
      }}
      {...props}
    />
  )
}

function CommandShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="command-shortcut"
      className={cn(
        "text-muted-foreground ml-auto text-xs tracking-widest",
        className
      )}
      {...props}
    />
  )
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
}
