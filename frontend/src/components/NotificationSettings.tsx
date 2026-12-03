"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, SectionTitle } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import {
  currentSubscription,
  disablePush,
  enablePush,
  notificationPermission,
  pushSupported,
  showTestNotification,
} from "@/lib/push";
import { IconBell, IconCheck, IconAlert } from "@/components/Icons";

export function NotificationSettings({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (value: boolean) => void;
}) {
  const toast = useToast();
  const [supported, setSupported] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const ok = pushSupported();
      setSupported(ok);
      setPermission(notificationPermission());

      if (!ok) return;

      const [subscription, keys] = await Promise.all([
        currentSubscription().catch(() => null),
        api<{ configured: boolean }>("/push/public-key").catch(() => null),
      ]);

      if (cancelled) return;
      setSubscribed(Boolean(subscription));
      setServerReady(keys?.configured ?? null);
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  async function persist(value: boolean) {
    onChange(value);
    await api("/settings", {
      method: "PATCH",
      body: JSON.stringify({ notifications: value }),
    });
  }

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      await enablePush();
      await persist(true);
      setSubscribed(true);
      setPermission(notificationPermission());
      toast.success("Notifications activées sur cet appareil.");
    } catch (cause) {
      const message =
        cause instanceof Error
          ? cause.message
          : "Activation des notifications impossible.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      await disablePush();
      await persist(false);
      setSubscribed(false);
      toast.info("Notifications désactivées sur cet appareil.");
    } catch {
      setError("Désactivation impossible. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setError(null);
    try {
      await showTestNotification();
      toast.success("Notification de test envoyée.");
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Test impossible.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const active = subscribed && enabled;

  return (
    <Card className="p-4 sm:p-5">
      <SectionTitle
        title="Notifications et rappels"
        action={
          <Badge color={active ? "#178a53" : "#667085"}>
            {active ? "Actives" : "Inactives"}
          </Badge>
        }
      />

      <div className="flex items-start gap-3">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
            active
              ? "bg-lid-green/10 text-lid-green"
              : "bg-lid-blue-soft text-lid-blue"
          }`}
        >
          <IconBell size={19} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            Recevez vos rappels sur cet appareil
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-lid-muted">
            Les rappels d&apos;activités, le brief du matin et la pensée du jour
            arrivent même lorsque l&apos;onglet est fermé.
          </p>
        </div>
      </div>

      {!supported ? (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-lid-yellow/25 bg-lid-yellow/[0.06] px-3 py-2 text-xs text-lid-ink/75">
          <IconAlert size={14} className="mt-0.5 shrink-0 text-lid-yellow" />
          Ce navigateur ne prend pas en charge les notifications push. Essayez
          Chrome, Edge ou Firefox récent.
        </p>
      ) : null}

      {supported && serverReady === false ? (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-lid-yellow/25 bg-lid-yellow/[0.06] px-3 py-2 text-xs text-lid-ink/75">
          <IconAlert size={14} className="mt-0.5 shrink-0 text-lid-yellow" />
          Le serveur n&apos;a pas encore de clés VAPID. Les rappels seront
          disponibles dès que l&apos;administrateur les aura configurées.
        </p>
      ) : null}

      {permission === "denied" && supported ? (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-xs text-lid-red">
          <IconAlert size={14} className="mt-0.5 shrink-0" />
          Les notifications sont bloquées dans votre navigateur. Autorisez-les
          dans les réglages du site, puis rechargez cette page.
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-xs text-lid-red"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {active ? (
          <>
            <Button variant="secondary" size="sm" onClick={test} loading={busy}>
              <IconCheck size={14} />
              Envoyer un test
            </Button>
            <Button variant="danger" size="sm" onClick={disable} loading={busy}>
              Désactiver
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            onClick={enable}
            loading={busy}
            disabled={!supported || serverReady === false}
          >
            <IconBell size={14} />
            Activer sur cet appareil
          </Button>
        )}
        {subscribed && !enabled ? (
          <span className="text-[11px] text-lid-muted">
            Abonnement présent : activez les notifications pour le réutiliser.
          </span>
        ) : null}
      </div>
    </Card>
  );
}
