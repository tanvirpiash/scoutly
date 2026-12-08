import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** `false` while rendering on the server (and during hydration), `true` in the browser. */
export function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
