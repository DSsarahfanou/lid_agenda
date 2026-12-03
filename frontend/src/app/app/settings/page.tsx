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
  PageHeader,
  SectionTitle,
  Select,
  Spinner,
} from "@/components/ui";
import { NotificationSettings } from "@/components/NotificationSettings";
import { useConfirm } from "@/components/Confirm";
import { useToast } from "@/components/Toast";
import { api, currentTimezone, download, logout } from "@/lib/api";
import { DAY_NAMES, formatDateTime, minutesToHours } from "@/lib/format";
import { QUADRANTS, type AvailabilitySlot, type Settings, type User } from "@/lib/types";
import {
  IconDownload,
  IconLogout,
  IconRefresh,
  IconSettings,
  IconTrash,
  IconUser,
} from "@/components/Icons";

type ProfileDraft = {
  name: string;
  timezone: string;
  password: string;
  confirmation: string;
};

export default function SettingsPage() {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [backups, setBackups] = useState<
    { id: number; revision: number; task_count: number; created_at: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
      const [me, settingsResponse, slotsResponse, backupsResponse] =
        await Promise.all([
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
      toast.success("Profil mis à jour.");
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
      toast.success("Préférences enregistrées.");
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
      toast.success("Plage ajoutée.");
      void load();
    } catch {
      setError(
        "Ajout impossible : la plage chevauche peut-être une plage existante.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeSlot(slot: AvailabilitySlot) {
    try {
      await api(`/availability/${slot.id}`, { method: "DELETE" });
      toast.success("Plage retirée.");
      void load();
    } catch {
      toast.error("Suppression impossible.");
    }
  }

  async function createBackup() {
    setSaving(true);
    try {
      await api("/backups", { method: "POST" });
      toast.success("Version de sauvegarde créée.");
      void load();
    } catch {
      toast.error("Sauvegarde impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function restoreBackup(id: number) {
    const accepted = await confirm({
      title: "Restaurer cette version ?",
      message:
        "Vos activités et objectifs actuels seront remplacés par le contenu de cette sauvegarde.",
      confirmLabel: "Restaurer",
      tone: "danger",
    });
    if (!accepted) return;
    setSaving(true);
    try {
      await api(`/backups/${id}/restore`, { method: "POST" });
      toast.success("Sauvegarde restaurée.");
      void load();
    } catch {
      toast.error("Restauration impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    const accepted = await confirm({
      title: "Se déconnecter ?",
      message: "Vous devrez saisir vos identifiants pour revenir.",
      confirmLabel: "Se déconnecter",
    });
    if (!accepted) return;
    await logout().catch(() => null);
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return <Spinner label="Chargement de vos réglages…" />;
  }

  const totalAvailability = (settings?.availability ?? []).reduce(
    (sum: number, value) => sum + (value ?? 0),
    0,
  );

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Compte"
        title="Réglages"
        subtitle="Profil, disponibilités, rappels et sauvegardes."
        actions={
          <Button variant="secondary" onClick={signOut}>
            <IconLogout size={15} />
            Se déconnecter
          </Button>
        }
      />

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
        >
          {error}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <SectionTitle
            title="Profil"
            action={
              <Badge color={user?.google_linked ? "#178a53" : "#667085"}>
                {user?.google_linked ? "Google lié" : "Google non lié"}
              </Badge>
            }
          />
          <form onSubmit={saveProfile} className="flex flex-col gap-3">
            <Field label="Nom">
              <Input
                required
                autoComplete="name"
                value={profile.name}
                onChange={(event) =>
                  setProfile({ ...profile, name: event.target.value })
                }
              />
            </Field>
            <Field
              label="Adresse email"
              hint="L'adresse ne peut pas être modifiée."
            >
              <Input value={user?.email ?? ""} disabled />
            </Field>
            <Field
              label="Fuseau horaire"
              hint="Utilisé pour les rappels et les briefs quotidiens."
            >
              <Input
                list="lid-timezones"
                value={profile.timezone}
                onChange={(event) =>
                  setProfile({ ...profile, timezone: event.target.value })
                }
              />
              <datalist id="lid-timezones">
                <option value="Africa/Porto-Novo" />
                <option value="Africa/Lagos" />
                <option value="Africa/Abidjan" />
                <option value="Africa/Dakar" />
                <option value="Europe/Paris" />
                <option value="UTC" />
              </datalist>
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
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-lid-muted">
                <IconUser size={13} />
                Membre LiD Agenda
              </span>
              <Button type="submit" loading={saving}>
                Enregistrer le profil
              </Button>
            </div>
          </form>
        </Card>

        {settings ? (
          <Card className="p-4 sm:p-5">
            <SectionTitle
              title="Préférences"
              action={
                <span className="inline-flex items-center gap-1.5 text-[11px] text-lid-muted">
                  <IconSettings size={13} />
                  Affichage et rappels
                </span>
              }
            />
            <form onSubmit={saveSettings} className="flex flex-col gap-4">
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
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lid-muted">
                  Couleurs des quadrants
                </span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {settings.colors.map((color, index) => (
                    <label key={index} className="flex flex-col gap-1">
                      <input
                        type="color"
                        aria-label={`Couleur ${QUADRANTS[index]?.label ?? index + 1}`}
                        value={color}
                        onChange={(event) => {
                          const next = [...settings.colors];
                          next[index] = event.target.value;
                          updateSetting("colors", next);
                        }}
                        className="h-9 w-full cursor-pointer rounded-lg border border-lid-ink/10 bg-white p-0.5"
                      />
                      <span className="truncate text-center text-[9px] font-medium uppercase tracking-wide text-lid-muted">
                        {QUADRANTS[index]?.short ?? index + 1}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-lid-muted">
                  Capacité par jour (minutes)
                </span>
                <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {settings.availability.map((value, index) => (
                    <label
                      key={index}
                      className="flex flex-col gap-1 text-[10px] font-medium text-lid-muted"
                    >
                      {DAY_NAMES[index].slice(0, 3)}
                      <Input
                        type="number"
                        min={0}
                        max={1440}
                        value={value ?? ""}
                        placeholder="—"
                        onChange={(event) => {
                          const next = [...settings.availability];
                          next[index] =
                            event.target.value === ""
                              ? null
                              : Number(event.target.value);
                          updateSetting("availability", next);
                        }}
                        className="px-1.5 text-xs"
                      />
                    </label>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-lid-muted">
                  Total déclaré : {minutesToHours(totalAvailability)} par semaine.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Délai de rappel par défaut (min)">
                  <Input
                    type="number"
                    min={0}
                    max={10080}
                    value={settings.lead}
                    onChange={(event) =>
                      updateSetting("lead", Number(event.target.value))
                    }
                  />
                </Field>
                <Field
                  label="Rappels additionnels (minutes)"
                  hint="Séparés par des virgules."
                >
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

              <div className="flex flex-col gap-3 rounded-xl border border-lid-ink/8 bg-white/60 p-3">
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="block font-medium">Rappels d&apos;activités</span>
                    <span className="block text-[11px] text-lid-muted">
                      Envoyer les rappels définis sur chaque activité.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={settings.reminders}
                    onChange={(event) =>
                      updateSetting("reminders", event.target.checked)
                    }
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="block font-medium">Routine du matin</span>
                    <span className="block text-[11px] text-lid-muted">
                      Un brief avec vos priorités du jour.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={settings.morning}
                    onChange={(event) =>
                      updateSetting("morning", event.target.checked)
                    }
                  />
                </label>
                {settings.morning ? (
                  <Field label="Heure du brief">
                    <Input
                      type="time"
                      value={settings.morning_time}
                      onChange={(event) =>
                        updateSetting("morning_time", event.target.value)
                      }
                    />
                  </Field>
                ) : null}
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="block font-medium">Pensée du jour</span>
                    <span className="block text-[11px] text-lid-muted">
                      Une citation courte pour garder le cap.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={settings.thought}
                    onChange={(event) =>
                      updateSetting("thought", event.target.checked)
                    }
                  />
                </label>
                {settings.thought ? (
                  <Field label="Heure de la pensée">
                    <Input
                      type="time"
                      value={settings.thought_time}
                      onChange={(event) =>
                        updateSetting("thought_time", event.target.value)
                      }
                    />
                  </Field>
                ) : null}
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={saving}>
                  Enregistrer les préférences
                </Button>
              </div>
            </form>
          </Card>
        ) : null}
      </div>

      {settings ? (
        <NotificationSettings
          enabled={settings.notifications}
          onChange={(value) => updateSetting("notifications", value)}
        />
      ) : null}

      <Card className="p-4 sm:p-5">
        <SectionTitle
          title="Disponibilités détaillées"
          action={
            <span className="text-[11px] text-lid-muted">
              {slots.length} plage{slots.length > 1 ? "s" : ""}
            </span>
          }
        />
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col gap-2">
            {slots.length === 0 ? (
              <EmptyState title="Aucune plage détaillée" icon="◷">
                Ajoutez des plages disponibles ou protégées pour affiner votre
                capacité.
              </EmptyState>
            ) : (
              slots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-lid-ink/8 bg-white/70 px-3 py-2 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-9 shrink-0 text-[11px] font-semibold uppercase text-lid-muted">
                      {DAY_NAMES[slot.day].slice(0, 3)}
                    </span>
                    <span className="tabular-nums">
                      {slot.start}–{slot.end}
                    </span>
                    {slot.label ? (
                      <span className="truncate text-xs text-lid-muted">
                        {slot.label}
                      </span>
                    ) : null}
                    <Badge
                      color={slot.type === "protected" ? "#b87d00" : "#178a53"}
                    >
                      {slot.type === "protected" ? "Protégée" : "Disponible"}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSlot(slot)}
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-lid-red transition-colors hover:bg-lid-red/5"
                    aria-label="Retirer cette plage"
                  >
                    <IconTrash size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={addSlot}
            className="flex flex-col gap-2 rounded-xl border border-lid-ink/8 bg-white/60 p-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <Field label="Jour">
                <Select
                  value={slotDraft.day}
                  onChange={(event) =>
                    setSlotDraft({ ...slotDraft, day: event.target.value })
                  }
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
                  onChange={(event) =>
                    setSlotDraft({ ...slotDraft, type: event.target.value })
                  }
                >
                  <option value="available">Disponible</option>
                  <option value="protected">Protégée</option>
                </Select>
              </Field>
              <Field label="Début">
                <Input
                  type="time"
                  value={slotDraft.start}
                  onChange={(event) =>
                    setSlotDraft({ ...slotDraft, start: event.target.value })
                  }
                />
              </Field>
              <Field label="Fin">
                <Input
                  type="time"
                  value={slotDraft.end}
                  onChange={(event) =>
                    setSlotDraft({ ...slotDraft, end: event.target.value })
                  }
                />
              </Field>
            </div>
            <Field label="Libellé" hint="Facultatif">
              <Input
                placeholder="Ex. Bureau, cours du soir…"
                value={slotDraft.label}
                onChange={(event) =>
                  setSlotDraft({ ...slotDraft, label: event.target.value })
                }
              />
            </Field>
            <Button type="submit" variant="secondary" loading={saving}>
              Ajouter la plage
            </Button>
          </form>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <SectionTitle title="Exporter mes données" />
          <p className="mb-3 text-xs leading-relaxed text-lid-muted">
            Vos données restent les vôtres. Exportez-les à tout moment dans le
            format qui vous convient.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => download("export/json")}>
              <IconDownload size={14} />
              Sauvegarde JSON
            </Button>
            <Button variant="secondary" onClick={() => download("export/ics")}>
              <IconDownload size={14} />
              Calendrier ICS
            </Button>
            <Button variant="secondary" onClick={() => download("export/csv")}>
              <IconDownload size={14} />
              Tableur CSV
            </Button>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <SectionTitle
            title="Versions sauvegardées"
            action={
              <Button
                size="sm"
                variant="quiet"
                onClick={createBackup}
                loading={saving}
              >
                <IconRefresh size={13} />
                Créer une version
              </Button>
            }
          />
          {backups.length === 0 ? (
            <EmptyState title="Aucune version enregistrée" icon="◷">
              Créez une version avant une grosse réorganisation.
            </EmptyState>
          ) : (
            <ul className="flex max-h-52 flex-col gap-1.5 overflow-y-auto pr-1 text-sm">
              {backups.map((backup) => (
                <li
                  key={backup.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-lid-ink/8 bg-white/70 px-3 py-1.5"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-semibold">v{backup.revision}</span> ·{" "}
                    {backup.task_count} activité(s)
                    <span className="ml-2 text-xs text-lid-muted">
                      {formatDateTime(backup.created_at)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => restoreBackup(backup.id)}
                    className="shrink-0 text-xs font-semibold text-lid-blue hover:underline"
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
