/* Scoutly service worker: shows Web Push notifications (see src/server/services/push.ts). */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "Scoutly";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/notification-icon.png",
      badge: "/notification-badge.png",
      tag: data.tag,
      renotify: !!data.tag,
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url === target && "focus" in client) return client.focus();
      }
      // Reuse any open panel tab before opening a new one.
      const any = clients.find((c) => "navigate" in c);
      if (any) return any.navigate(target).then((c) => c && c.focus());
      return self.clients.openWindow(target);
    }),
  );
});
