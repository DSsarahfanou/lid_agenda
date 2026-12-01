"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Select,
  Spinner,
} from "@/components/ui";
import { api, currentTimezone, download, logout } from "@/lib/api";
import { DAY_NAMES, formatDateTime, minutesToHours } from "@/lib/format";
import type { AvailabilitySlot, Settings, User } from "@/lib/types";

type ProfileDraft = { name: string; timezone: string; password: string; confirmation: string };

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [backups, setBackups] = useState<{ id: number; revision: number; task_count: number; created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileDraft>({
    name: "",
    timezone: currentTimezone(),
    password: "",
    confirmation: "",
  });
  const [slotDraft, setSlotDraft] = useState({
    day: "1",
    start: "08:00",
    end: "12:00",
    label: "",
    type: "available",
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [me, settingsResponse, slotsResponse, backupsResponse] = await Promise.all([
        api<{ user: User; settings: Settings }>("/auth/me"),
        api<{ data: Settings }>("/settings"),
        api<{ data: AvailabilitySlot[] }>("/availability"),
        api<{ data: typeof backups }>("/backups"),
      ]);
      setUser(me.user);
      setSettings(settingsResponse.data);
      setSlots(slotsResponse.data);
      setBackups(backupsResponse.data);
      setProfile((current) => ({
        ...current,
        name: me.user.name,
        timezone: me.user.timezone || currentTimezone(),
      }));
    } catch {
      setError("Impossible de charger les réglages.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function flash(message: string) {
    setNotice(message);
    setTimeout(() => setNotice(null), 3500);
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        name: profile.name,
        timezone: profile.timezone,
      };
      if (profile.password) {
        payload.password = profile.password;
        payload.password_confirmation = profile.confirmation;
      }
      const response = await api<{ user: User }>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setUser(response.user);
      setProfile((current) => ({ ...current, password: "", confirmation: "" }));
      flash("Profil mis à jour.");
    } catch {
      setError("Mise à jour du profil impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError(null);
    try {
      const response = await api<{ data: Settings }>("/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      setSettings(response.data);
      flash("Préférences enregistrées.");
    } catch {
      setError("Enregistrement des préférences impossible.");
    } finally {
      setSaving(false);
    }
  }

  function updateSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((current) => (current ? { ...current, [key]: value } : current));
  }

  async function addSlot(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api("/availability", {
        method: "POST",
        body: JSON.stringify({
          day: Number(slotDraft.day),
          start: slotDraft.start,
          end: slotDraft.end,
          label: slotDraft.label || null,
          type: slotDraft.type,
        }),
      });
      setSlotDraft((current) => ({ ...current, label: "" }));
      void load();
    } catch {
      setError("Ajout impossible : la plage chevauche peut-être une plage existante.");
    } finally {
      setSaving(false);
    }
  }

  async function removeSlot(slot: AvailabilitySlot) {
    await api(`/availability/${slot.id}`, { method: "DELETE" }).catch(() => null);
    void load();
  }

  async function createBackup() {
    setSaving(true);
    try {
      await api("/backups", { method: "POST" });
      void load();
      flash("Version de sauvegarde créée.");
    } finally {
      setSaving(false);
    }
  }

  async function restoreBackup(id: number) {
    if (!window.confirm("Restaurer cette version ? Vos données actuelles seront remplacées.")) {
      return;
    }
    setSaving(true);
    try {
      await api(`/backups/${id}/restore`, { method: "POST" });
      void load();
      flash("Sauvegarde restaurée.");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    await logout().catch(() => null);
    router.replace("/login");
    router.refresh();
  }

  if (loading) return <Spinner />;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Réglages</h1>
          <p className="mt-1 text-sm text-black/50">
            Profil, disponibilités, rappels et sauvegardes.
          </p>
        </div>
        <Button variant="secondary" onClick={signOut}>
          Se déconnecter
        </Button>
      </header>

      {notice ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">
            Profil
          </h2>
          <form onSubmit={saveProfile} className="flex flex-col gap-3">
            <Field label="Nom">
              <Input
                required
                value={profile.name}
                onChange={(event) => setProfile({ ...profile, name: event.target.value })}
              />
            </Field>
            <Field label="Adresse email" hint="L'adresse ne peut pas être modifiée.">
              <Input value={user?.email ?? ""} disabled />
            </Field>
            <Field label="Fuseau horaire">
              <Input
                value={profile.timezone}
                onChange={(event) =>
                  setProfile({ ...profile, timezone: event.target.value })
                }
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nouveau mot de passe">
                <Input
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                  value={profile.password}
                  onChange={(event) =>
                    setProfile({ ...profile, password: event.target.value })
                  }
                />
              </Field>
              <Field label="Confirmation">
                <Input
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                  value={profile.confirmation}
                  onChange={(event) =>
                    setProfile({ ...profile, confirmation: event.target.value })
                  }
                />
              </Field>
            </div>
            <div className="flex items-center justify-between">
              <Badge color={user?.google_linked ? "#287d70" : "#6b6a66"}>
                {user?.google_linked ? "Google lié" : "Google non lié"}
              </Badge>
              <Button type="submit" disabled={saving}>
                Enregistrer le profil
              </Button>
            </div>
          </form>
        </Card>

        {settings ? (
          <Card>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">
              Préférences
            </h2>
            <form onSubmit={saveSettings} className="flex flex-col gap-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Premier jour">
                  <Select
                    value={String(settings.first_day)}
                    onChange={(event) =>
                      updateSetting("first_day", Number(event.target.value))
                    }
                  >
                    <option value="0">Dimanche</option>
                    <option value="1">Lundi</option>
                  </Select>
                </Field>
                <Field label="Début de journée">
                  <Input
                    type="number"
                    min={0}
                    max={23}
                    value={settings.start_hour}
                    onChange={(event) =>
                      updateSetting("start_hour", Number(event.target.value))
                    }
                  />
                </Field>
                <Field label="Fin de journée">
                  <Input
                    type="number"
                    min={1}
                    max={24}
                    value={settings.end_hour}
                    onChange={(event) =>
                      updateSetting("end_hour", Number(event.target.value))
                    }
                  />
                </Field>
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-black/50">
                  Couleurs des quadrants
                </span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {settings.colors.map((color, index) => (
                    <input
                      key={index}
                      type="color"
                      aria-label={`Couleur ${index + 1}`}
                      value={color}
                      onChange={(event) => {
                        const next = [...settings.colors];
                        next[index] = event.target.value;
                        updateSetting("colors", next);
                      }}
                      className="h-9 w-full cursor-pointer rounded-lg border border-black/10 bg-white p-0.5"
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-black/50">
                  Capacité par jour (minutes)
                </span>
                <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {settings.availability.map((value, index) => (
                    <label key={index} className="flex flex-col gap-1 text-[11px] text-black/45">
                      {DAY_NAMES[index].slice(0, 3)}
                      <Input
                        type="number"
                        min={0}
                        max={1440}
                        value={value ?? ""}
                        onChange={(event) => {
                          const next = [...settings.availability];
                          next[index] =
                            event.target.value === "" ? null : Number(event.target.value);
                          updateSetting("availability", next);
                        }}
                        className="px-2 py-1 text-xs"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Délai de rappel par défaut (min)">
                  <Input
                    type="number"
                    min={0}
                    max={10080}
                    value={settings.lead}
                    onChange={(event) => updateSetting("lead", Number(event.target.value))}
                  />
                </Field>
                <Field label="Rappels additionnels (minutes, séparés par des virgules)">
                  <Input
                    value={(settings.default_delays ?? []).join(", ")}
                    onChange={(event) =>
                      updateSetting(
                        "default_delays",
                        event.target.value
                          .split(/[,;\s]+/)
                          .filter(Boolean)
                          .map(Number)
                          .filter((value) => Number.isFinite(value)),
                      )
                    }
                  />
                </Field>
              </div>

              <div className="grid gap-2 text-sm text-black/65 sm:grid-cols-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.reminders}
                    onChange={(event) => updateSetting("reminders", event.target.checked)}
                  />
                  Rappels activés
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.notifications}
                    onChange={(event) => updateSetting("notifications", event.target.checked)}
                  />
                  Notifications navigateur
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.morning}
                    onChange={(event) => updateSetting("morning", event.target.checked)}
                  />
                  Routine du matin
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.thought}
                    onChange={(event) => updateSetting("thought", event.target.checked)}
                  />
                  Pensée du jour
                </label>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  Enregistrer les préférences
                </Button>
              </div>
            </form>
          </Card>
        ) : null}
      </div>

      <Card>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">
          Disponibilités détaillées
        </h2>
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col gap-2">
            {slots.length === 0 ? (
              <EmptyState title="Aucune plage détaillée">
                Ajoutez des plages disponibles ou protégées.
              </EmptyState>
            ) : (
              slots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-black/5 bg-white/70 px-3 py-2 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-9 shrink-0 text-xs text-black/45">
                      {DAY_NAMES[slot.day].slice(0, 3)}
                    </span>
                    <span className="tabular-nums">
                      {slot.start}–{slot.end}
                    </span>
                    {slot.label ? (
                      <span className="truncate text-xs text-black/45">{slot.label}</span>
                    ) : null}
                    <Badge color={slot.type === "protected" ? "#a66518" : "#287d70"}>
                      {slot.type === "protected" ? "Protégée" : "Disponible"}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSlot(slot)}
                    className="text-xs text-red-700 hover:underline"
                  >
                    Retirer
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addSlot} className="flex flex-col gap-2 rounded-xl border border-black/5 bg-white/60 p-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Jour">
                <Select
                  value={slotDraft.day}
                  onChange={(event) => setSlotDraft({ ...slotDraft, day: event.target.value })}
                >
                  {DAY_NAMES.map((name, index) => (
                    <option key={index} value={index}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Type">
                <Select
                  value={slotDraft.type}
                  onChange={(event) => setSlotDraft({ ...slotDraft, type: event.target.value })}
                >
                  <option value="available">Disponible</option>
                  <option value="protected">Protégée</option>
                </Select>
              </Field>
              <Field label="Début">
                <Input
                  type="time"
                  value={slotDraft.start}
                  onChange={(event) => setSlotDraft({ ...slotDraft, start: event.target.value })}
                />
              </Field>
              <Field label="Fin">
                <Input
                  type="time"
                  value={slotDraft.end}
                  onChange={(event) => setSlotDraft({ ...slotDraft, end: event.target.value })}
                />
              </Field>
            </div>
            <Field label="Libellé">
              <Input
                value={slotDraft.label}
                onChange={(event) => setSlotDraft({ ...slotDraft, label: event.target.value })}
              />
            </Field>
            <Button type="submit" variant="secondary" disabled={saving}>
              Ajouter la plage
            </Button>
            <p className="text-[11px] text-black/40">
              Total disponible saisi :{" "}
              {minutesToHours(
                (settings?.availability ?? []).reduce(
                  (sum: number, value) => sum + (value ?? 0),
                  0,
                ),
              )}{" "}
              par semaine.
            </p>
          </form>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">
            Exporter
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => download("export/json")}>
              Sauvegarde JSON
            </Button>
            <Button variant="secondary" onClick={() => download("export/ics")}>
              Calendrier ICS
            </Button>
            <Button variant="secondary" onClick={() => download("export/csv")}>
              Tableur CSV
            </Button>
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">
              Versions sauvegardées
            </h2>
            <Button size="sm" variant="quiet" onClick={createBackup} disabled={saving}>
              + Version
            </Button>
          </div>
          {backups.length === 0 ? (
            <EmptyState title="Aucune version enregistrée" />
          ) : (
            <ul className="flex max-h-52 flex-col gap-1.5 overflow-y-auto pr-1 text-sm">
              {backups.map((backup) => (
                <li
                  key={backup.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-black/5 bg-white/70 px-3 py-1.5"
                >
                  <span>
                    v{backup.revision} · {backup.task_count} activité(s)
                    <span className="ml-2 text-xs text-black/40">
                      {formatDateTime(backup.created_at)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => restoreBackup(backup.id)}
                    className="text-xs text-lid-iu hover:underline"
                  >
                    Restaurer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
