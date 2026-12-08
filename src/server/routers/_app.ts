import { createCallerFactory, createTRPCRouter } from "../trpc";
import { authRouter } from "./auth";
import { billingRouter } from "./billing";
import { dashboardRouter } from "./dashboard";
import { leadsRouter } from "./leads";
import { mediaRouter } from "./media";
import { notificationsRouter } from "./notifications";
import { recordingsRouter } from "./recordings";
import { settingsRouter } from "./settings";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  dashboard: dashboardRouter,
  media: mediaRouter,
  recordings: recordingsRouter,
  leads: leadsRouter,
  settings: settingsRouter,
  billing: billingRouter,
  notifications: notificationsRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
