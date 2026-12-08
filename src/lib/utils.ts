import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Date → "YYYY-MM-DD" in the user's local time zone (for date-range filters). */
export const toDay = (date: Date) => date.toLocaleDateString("en-CA");
