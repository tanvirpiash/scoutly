import { createEnv } from "@t3-oss/env-nextjs";
import { minLength, optional, pipe, regex, string, url } from "valibot";

export const env = createEnv({
  server: {
    /** Secret used by Better Auth to sign session cookies. */
    BETTER_AUTH_SECRET: pipe(string(), minLength(32)),
    /** Public origin of the app, e.g. http://localhost:3000 */
    BETTER_AUTH_URL: optional(pipe(string(), url())),
    /** Hosted Postgres (Neon on Vercel). When unset, local PGlite is used. */
    DATABASE_URL: optional(pipe(string(), url())),
    /** Directory where PGlite keeps the Postgres data files. */
    DATABASE_DIR: optional(string(), "./.data/pglite"),
    /** Directory for uploaded files (photos, NID images, recordings, attachments) and generated exports. */
    STORAGE_DIR: optional(string(), "./.data/storage"),
    /** Vercel Blob (private store). When unset, files are stored under STORAGE_DIR. */
    BLOB_READ_WRITE_TOKEN: optional(string()),
    /** Protects the nightly demo-reset cron route. */
    CRON_SECRET: optional(string()),
    /** Public demo login ("off" disables it). */
    DEMO_MODE: optional(string()),
    DEMO_EMAIL: optional(string()),
    DEMO_PASSWORD: optional(string()),
    /** Web Push (optional). Without these, admins still get in-app alerts. */
    VAPID_PUBLIC_KEY: optional(string()),
    VAPID_PRIVATE_KEY: optional(string()),
    VAPID_SUBJECT: optional(pipe(string(), regex(/^(mailto:|https:)/, "Must be a mailto: or https: URL"))),
  },
  client: {},
  experimental__runtimeEnv: {},
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
