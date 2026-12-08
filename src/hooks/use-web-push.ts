"use client";

import { useTRPC } from "@/trpc/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";

const SW_URL = "/sw.js";

function base64UrlToUint8Array(base64Url: string) {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const isSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const scriptOf = (r: ServiceWorkerRegistration) => (r.active ?? r.waiting ?? r.installing)?.scriptURL ?? "";

/** Our registration, matched by script URL (getRegistration() matches by page scope instead). */
async function ourRegistration() {
  const regs = await navigator.serviceWorker.getRegistrations();
  return regs.find((r) => new URL(scriptOf(r) || "about:blank").pathname === SW_URL) ?? null;
}

async function currentSubscription() {
  const reg = await ourRegistration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/**
 * Browsers that used the old Firebase setup still have firebase-messaging-sw.js registered on
 * scope "/" with an FCM push subscription. Remove it so it cannot be mistaken for ours.
 */
async function removeLegacyFirebaseWorker() {
  const regs = await navigator.serviceWorker.getRegistrations();
  for (const r of regs) {
    if (scriptOf(r).includes("firebase-messaging-sw.js")) {
      await (await r.pushManager.getSubscription())?.unsubscribe().catch(() => undefined);
      await r.unregister();
    }
  }
  localStorage.removeItem("recordingSubscription");
  localStorage.removeItem("recordingTopic");
}

const sameKey = (a: ArrayBuffer | null | undefined, b: Uint8Array) =>
  !!a && a.byteLength === b.byteLength && new Uint8Array(a).every((v, i) => v === b[i]);

/**
 * Desktop (OS) notifications via standard Web Push. Opt-in: the permission prompt is only shown
 * from `enable()`, which must be called from a user action (e.g. a menu click).
 */
export function useWebPush() {
  const trpc = useTRPC();
  const config = useQuery({ ...trpc.notifications.pushConfig.queryOptions(), staleTime: Infinity });
  const subscribeMutation = useMutation(trpc.notifications.pushSubscribe.mutationOptions());
  const unsubscribeMutation = useMutation(trpc.notifications.pushUnsubscribe.mutationOptions());
  const testMutation = useMutation(trpc.notifications.pushTest.mutationOptions());

  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");

  useEffect(() => {
    if (!isSupported()) return;
    setSupported(true);
    setPermission(Notification.permission);
    removeLegacyFirebaseWorker()
      .catch(() => undefined)
      .then(currentSubscription)
      .then((s) => setSubscribed(!!s));
  }, []);

  const enable = useCallback(async () => {
    const publicKey = config.data?.publicKey;
    if (!isSupported() || !publicKey) throw new Error("Desktop notifications are not available.");

    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") throw new Error("Notification permission was not granted.");

    await removeLegacyFirebaseWorker();
    const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
    await navigator.serviceWorker.ready;

    const serverKey = base64UrlToUint8Array(publicKey);
    let sub = await reg.pushManager.getSubscription();
    // A subscription made with another key (old setup, rotated VAPID keys) cannot receive our pushes.
    if (sub && !sameKey(sub.options.applicationServerKey, serverKey)) {
      await sub.unsubscribe();
      sub = null;
    }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey });

    const json = sub.toJSON();
    await subscribeMutation.mutateAsync({
      endpoint: sub.endpoint,
      keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" },
    });
    setSubscribed(true);
  }, [config.data?.publicKey, subscribeMutation]);

  /** Remove this browser's subscription (also called on sign-out). Never throws. */
  const disable = useCallback(async () => {
    if (!isSupported()) return;
    try {
      const sub = await currentSubscription();
      if (sub) {
        await unsubscribeMutation.mutateAsync({ endpoint: sub.endpoint }).catch(() => undefined);
        await sub.unsubscribe();
      }
    } finally {
      setSubscribed(false);
    }
  }, [unsubscribeMutation]);

  return {
    /** Browser supports push and the server has VAPID keys configured. */
    available: supported && !!config.data?.enabled,
    subscribed,
    permission,
    busy: subscribeMutation.isPending || unsubscribeMutation.isPending,
    enable,
    disable,
    sendTest: () => testMutation.mutateAsync(),
  };
}
