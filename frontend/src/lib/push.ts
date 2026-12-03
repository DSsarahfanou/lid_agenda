"use client";

import { api } from "@/lib/api";

export type PushKeyResponse = {
  public_key: string | null;
  configured: boolean;
};

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function notificationPermission(): NotificationPermission {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "denied";
  }
  return Notification.permission;
}

function base64UrlToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

export async function enablePush(): Promise<{
  endpoint: string;
  publicKey: string;
  authToken: string;
}> {
  if (!pushSupported()) {
    throw new Error("Les notifications ne sont pas prises en charge par ce navigateur.");
  }

  const keys = await api<PushKeyResponse>("/push/public-key");
  if (!keys.public_key) {
    throw new Error(
      "Les notifications ne sont pas encore configurées sur le serveur.",
    );
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("Autorisation refusée. Activez les notifications dans votre navigateur.");
  }

  const registration = await registerServiceWorker();
  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToUint8Array(keys.public_key),
    });
  }

  const json = subscription.toJSON();
  const publicKey = json.keys?.p256dh;
  const authToken = json.keys?.auth;

  if (!publicKey || !authToken) {
    throw new Error("Abonnement incomplet. Réessayez après avoir rechargé la page.");
  }

  await api("/push/subscribe", {
    method: "POST",
    body: JSON.stringify({
      endpoint: subscription.endpoint,
      public_key: publicKey,
      auth_token: authToken,
      content_encoding: "aes128gcm",
    }),
  });

  return {
    endpoint: subscription.endpoint,
    publicKey,
    authToken,
  };
}

export async function disablePush(): Promise<void> {
  if (!pushSupported()) return;
  const subscription = await currentSubscription();
  if (!subscription) return;

  const endpoint = subscription.endpoint;

  try {
    await api("/push/subscribe", {
      method: "DELETE",
      body: JSON.stringify({ endpoint }),
    });
  } finally {
    await subscription.unsubscribe().catch(() => null);
  }
}

export async function showTestNotification(): Promise<void> {
  if (!pushSupported() || Notification.permission !== "granted") {
    throw new Error("Autorisez d'abord les notifications.");
  }
  const registration = await registerServiceWorker();
  await registration.showNotification("LiD Agenda", {
    body: "Les notifications fonctionnent. Vous recevrez vos rappels ici.",
    icon: "/icon.png",
    badge: "/icon.png",
    tag: "lid-test",
  });
}
