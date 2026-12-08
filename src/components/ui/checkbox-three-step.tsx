"use client";
import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { CheckIcon, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

type CheckboxState = "unchecked" | "indeterminate" | "checked";

function Checkbox({
  className,
  checked: controlledChecked,
  onCheckedChange,
  ...props
}: Omit<CheckboxPrimitive.Root.Props, "checked" | "onCheckedChange"> & {
  checked?: CheckboxState | boolean;
  onCheckedChange?: (state: CheckboxState) => void;
}) {
  const [state, setState] = React.useState<CheckboxState>("unchecked");

  const isControlled = controlledChecked !== undefined;
  const currentState = isControlled
    ? typeof controlledChecked === "string"
      ? controlledChecked
      : controlledChecked
        ? "checked"
        : "unchecked"
    : state;

  const handleClick = () => {
    const nextState: CheckboxState =
      currentState === "unchecked" ? "indeterminate" : currentState === "indeterminate" ? "checked" : "unchecked";

    if (!isControlled) {
      setState(nextState);
    }

    onCheckedChange?.(nextState);
  };

  const isChecked = currentState === "checked";
  const isIndeterminate = currentState === "indeterminate";

  return (
    <CheckboxPrimitive.Root
      data-slot='checkbox'
      checked={isChecked}
      indeterminate={isIndeterminate}
      onCheckedChange={handleClick}
      className={cn(
        "peer inline-flex items-center justify-center border-input dark:bg-input/30 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary data-indeterminate:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-[4px] border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot='checkbox-indicator'
        className='flex items-center justify-center text-current transition-none'
      >
        {isIndeterminate ? (
          <Minus color='currentColor' className='size-3.5' />
        ) : isChecked ? (
          <CheckIcon className='size-3.5' />
        ) : null}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
