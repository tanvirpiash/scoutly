/**
 * Response types, inferred from the tRPC router: they can't drift from what the server returns.
 * (These replace the hand-written interfaces that described the old REST API.)
 */
import type { AppRouter } from "@/server/routers/_app";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

// Media
export type MediaListResponse = RouterOutputs["media"]["list"];
export type MediaItem = MediaListResponse["data"][number];
export type FileData = NonNullable<MediaItem["photo"]>;
export type Recording = RouterOutputs["recordings"]["list"]["data"][number];

// Leads
export type LeadListResponse = RouterOutputs["leads"]["list"];
export type LeadItem = LeadListResponse["data"][number];

// Billing
export type RegularPaymentRecord = RouterOutputs["billing"]["payables"]["list"]["data"][number];
export type BonusPaymentRecord = RegularPaymentRecord;
export type CashPaymentRecord = RouterOutputs["billing"]["cash"]["list"]["data"][number];
export type Payment = RouterOutputs["billing"]["history"]["list"]["data"][number];

// Spreadsheet imports (all share one result shape)
export type ImportResult = RouterOutputs["media"]["import"];
export type ImportMediaResponse = ImportResult;
export type ImportLeadsResponse = ImportResult;
export type ImportRegularPaymentResponse = ImportResult;
export type ImportBonusPaymentResponse = ImportResult;

// Dashboard / settings
export type DashboardData = RouterOutputs["dashboard"]["summary"]["data"];
export type Setting = RouterOutputs["settings"]["list"]["data"][number];
