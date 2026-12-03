"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  Textarea,
} from "@/components/ui";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Publication } from "@/lib/types";
import { IconGlobe, IconPlus, IconSparkles } from "@/components/Icons";

const STATUS: Record<
  Publication["status"],
  { label: string; color: string }
> = {
  submitted: { label: "En attente", color: "#b87d00" },
  published: { label: "Publiée", color: "#178a53" },
  revision: { label: "À corriger", color: "#0e9fd8" },
  rejected: { label: "Refusée", color: "#c62828" },
};

const KINDS: [string, string][] = [
  ["opportunity", "Opportunité"],
  ["training", "Formation"],
  ["meeting", "Rencontre"],
  ["program", "Programme"],
];

type Draft = {
  title: string;
  url: string;
  kind: string;
  coverage: string;
  country: string;
  entity: string;
  summary: string;
  event_date: string;
  deadline: string;
};

const EMPTY: Draft = {
  title: "",
  url: "",
  kind: "opportunity",
  coverage: "national",
  country: "",
  entity: "",
  summary: "",
  event_date: "",
  deadline: "",
};

export default function PublicationsPage() {
  const toast = useToast();
  const [items, setItems] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<Publication | null>(null);
  const [reviewStatus, setReviewStatus] = useState<
    "published" | "revision" | "rejected"
  >("published");
  const [reviewNote, setReviewNote] = useState("");
  const [checked, setChecked] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api<{ data: Publication[] }>("/publications");
      setItems(response.data);
    } catch {
      setError("Impossible de charger les publications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      submitted: 0,
      published: 0,
      revision: 0,
      rejected: 0,
    };
    for (const item of items) map[item.status] += 1;
    return map;
  }, [items]);

  const visible = useMemo(
    () => (filter ? items.filter((item) => item.status === filter) : items),
    [items, filter],
  );

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setFormError(null);
    try {
      await api("/publications", {
        method: "POST",
        body: JSON.stringify({
          ...draft,
          country: draft.country || null,
          entity: draft.entity || null,
          summary: draft.summary || null,
          event_date: draft.event_date || null,
          deadline: draft.deadline || null,
        }),
      });
      setDraft(EMPTY);
      setOpen(false);
      toast.success("Publication proposée pour validation.");
      void load();
    } catch {
      setFormError("Enregistrement impossible. Vérifiez le titre et l'URL.");
    } finally {
      setPending(false);
    }
  }

  function openReview(item: Publication) {
    setReviewing(item);
    setReviewStatus("published");
    setReviewNote("");
    setChecked(false);
    setReviewError(null);
  }

  async function submitReview(event: React.FormEvent) {
    event.preventDefault();
    if (!reviewing) return;
    setPending(true);
    setReviewError(null);
    try {
      await api(`/publications/${reviewing.id}/review`, {
        method: "POST",
        body: JSON.stringify({
          status: reviewStatus,
          note: reviewNote || null,
          checked,
        }),
      });
      setReviewing(null);
      toast.success(
        reviewStatus === "published"
          ? "Publication validée."
          : "Décision enregistrée.",
      );
      void load();
    } catch {
      setReviewError(
        reviewStatus === "published" && !checked
          ? "Cochez la vérification avant de publier."
          : "Validation impossible.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Communauté"
        title="Publications"
        subtitle="Opportunités vérifiées, formations et programmes utiles à la communauté."
        actions={
          <Button onClick={() => setOpen(true)}>
            <IconPlus size={16} />
            Proposer
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(STATUS).map(([value, meta]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(filter === value ? "" : value)}
            aria-pressed={filter === value}
            className={`flex items-center justify-between gap-2 rounded-xl border bg-white/80 px-3 py-2.5 text-left transition-all ${
              filter === value
                ? "border-lid-blue/40 shadow-sm ring-1 ring-lid-blue/20"
                : "border-lid-ink/8 hover:border-lid-ink/20"
            }`}
          >
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-lid-muted">
                {meta.label}
              </span>
              <span
                className="block font-display text-xl font-semibold tabular-nums"
                style={{ color: meta.color }}
              >
                {counts[value]}
              </span>
            </span>
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: meta.color }}
            />
          </button>
        ))}
      </div>

      {loading ? <Spinner label="Chargement des publications…" /> : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
        >
          {error}
        </p>
      ) : null}

      {!loading && visible.length === 0 ? (
        <EmptyState
          icon="◎"
          title={
            filter
              ? "Aucune publication dans ce statut"
              : "Aucune publication pour le moment"
          }
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              <IconPlus size={14} />
              Proposer une publication
            </Button>
          }
        >
          {filter
            ? "Choisissez un autre filtre ou proposez une nouvelle ressource."
            : "Partagez une opportunité vérifiée avec la communauté."}
        </EmptyState>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {visible.map((item) => {
          const meta = STATUS[item.status];
          return (
            <Card
              key={item.id}
              className="flex flex-col gap-2.5 p-4"
              style={{ borderLeft: `3px solid ${meta.color}` }}
            >
              <div className="flex items-start justify-between gap-2">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="min-w-0 text-sm font-semibold leading-snug hover:text-lid-blue hover:underline"
                >
                  {item.title}
                </a>
                <Badge color={meta.color}>{meta.label}</Badge>
              </div>
              {item.summary ? (
                <p className="line-clamp-3 text-xs leading-relaxed text-lid-muted">
                  {item.summary}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-lid-muted">
                <span className="inline-flex items-center gap-1 font-medium text-lid-ink/65">
                  <IconGlobe size={11} />
                  {KINDS.find(([value]) => value === item.kind)?.[1] ??
                    item.kind}
                </span>
                <span>
                  {item.coverage === "international"
                    ? "International"
                    : "National"}
                </span>
                {item.country ? <span>{item.country}</span> : null}
                {item.deadline ? (
                  <span>Échéance {formatDate(item.deadline)}</span>
                ) : null}
                {item.published_at ? (
                  <span>Publiée le {formatDateTime(item.published_at)}</span>
                ) : null}
              </div>
              {item.review_note ? (
                <p className="rounded-lg bg-lid-ink/[0.04] px-2.5 py-1.5 text-xs text-lid-muted">
                  Note de suivi : {item.review_note}
                </p>
              ) : null}
              {item.status === "submitted" ? (
                <div className="mt-auto flex justify-end border-t border-lid-ink/5 pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openReview(item)}
                  >
                    Traiter la proposition
                  </Button>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Proposer une publication"
        description="Une opportunité utile, vérifiée avant d'être publiée."
        wide
      >
        <form onSubmit={create} className="flex flex-col gap-3">
          <Field label="Titre">
            <Input
              required
              autoFocus
              maxLength={500}
              placeholder="Ex. Appel à candidatures — programme d'incubation"
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
            />
          </Field>
          <Field label="Lien" hint="Le lien sera vérifié avant publication.">
            <Input
              type="url"
              required
              placeholder="https://…"
              value={draft.url}
              onChange={(event) =>
                setDraft({ ...draft, url: event.target.value })
              }
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <Select
                value={draft.kind}
                onChange={(event) =>
                  setDraft({ ...draft, kind: event.target.value })
                }
              >
                {KINDS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Portée">
              <Select
                value={draft.coverage}
                onChange={(event) =>
                  setDraft({ ...draft, coverage: event.target.value })
                }
              >
                <option value="national">Nationale</option>
                <option value="international">Internationale</option>
              </Select>
            </Field>
            <Field label="Pays">
              <Input
                placeholder="Bénin, Togo…"
                value={draft.country}
                onChange={(event) =>
                  setDraft({ ...draft, country: event.target.value })
                }
              />
            </Field>
            <Field label="Entité organisatrice">
              <Input
                placeholder="Nom de l'organisation"
                value={draft.entity}
                onChange={(event) =>
                  setDraft({ ...draft, entity: event.target.value })
                }
              />
            </Field>
            <Field label="Date de l'événement">
              <Input
                type="date"
                value={draft.event_date}
                onChange={(event) =>
                  setDraft({ ...draft, event_date: event.target.value })
                }
              />
            </Field>
            <Field label="Date limite">
              <Input
                type="date"
                value={draft.deadline}
                onChange={(event) =>
                  setDraft({ ...draft, deadline: event.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Résumé">
            <Textarea
              rows={3}
              maxLength={5000}
              placeholder="En quelques lignes : pour qui, pourquoi, comment participer…"
              value={draft.summary}
              onChange={(event) =>
                setDraft({ ...draft, summary: event.target.value })
              }
            />
          </Field>

          {formError ? (
            <p
              role="alert"
              className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
            >
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" loading={pending}>
              <IconSparkles size={15} />
              Envoyer pour validation
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={reviewing !== null}
        onClose={() => setReviewing(null)}
        title="Valider la publication"
        description={reviewing?.title}
      >
        {reviewing ? (
          <form onSubmit={submitReview} className="flex flex-col gap-3">
            <Field label="Décision">
              <Select
                value={reviewStatus}
                onChange={(event) =>
                  setReviewStatus(
                    event.target.value as typeof reviewStatus,
                  )
                }
              >
                <option value="published">Publier</option>
                <option value="revision">Demander une correction</option>
                <option value="rejected">Refuser</option>
              </Select>
            </Field>
            {reviewStatus === "published" ? (
              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-lid-ink/8 bg-white/60 px-3 py-2.5 text-sm text-lid-ink/75">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={checked}
                  onChange={(event) => setChecked(event.target.checked)}
                />
                J&apos;ai vérifié le lien et les informations.
              </label>
            ) : (
              <Field label="Motif / correction demandée">
                <Textarea
                  rows={3}
                  required
                  value={reviewNote}
                  onChange={(event) => setReviewNote(event.target.value)}
                />
              </Field>
            )}

            {reviewError ? (
              <p
                role="alert"
                className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
              >
                {reviewError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setReviewing(null)}
              >
                Annuler
              </Button>
              <Button type="submit" loading={pending}>
                Confirmer
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
