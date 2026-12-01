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
  Select,
  Spinner,
  Textarea,
} from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Publication } from "@/lib/types";

const STATUS: Record<Publication["status"], { label: string; color: string }> = {
  submitted: { label: "En attente", color: "#a66518" },
  published: { label: "Publiée", color: "#287d70" },
  revision: { label: "À corriger", color: "#b72e63" },
  rejected: { label: "Refusée", color: "#b3261e" },
};

const KINDS = [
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
  const [items, setItems] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<Publication | null>(null);
  const [reviewStatus, setReviewStatus] = useState<"published" | "revision" | "rejected">(
    "published",
  );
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
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Publications</h1>
          <p className="mt-1 text-sm text-black/50">
            Opportunités vérifiées, formations et programmes utiles.
          </p>
        </div>
        <div className="flex gap-2">
          <Select
            className="w-44"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">Tous les statuts</option>
            {Object.entries(STATUS).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </Select>
          <Button onClick={() => setOpen(true)}>+ Proposer</Button>
        </div>
      </header>

      {loading ? <Spinner /> : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {!loading && visible.length === 0 ? (
        <EmptyState title="Aucune publication">
          Proposez une opportunité à la communauté.
        </EmptyState>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {visible.map((item) => {
          const meta = STATUS[item.status];
          return (
            <Card key={item.id} className="flex flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-sm font-semibold hover:underline"
                >
                  {item.title}
                </a>
                <Badge color={meta.color}>{meta.label}</Badge>
              </div>
              {item.summary ? (
                <p className="line-clamp-3 text-xs text-black/55">{item.summary}</p>
              ) : null}
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-black/45">
                <span>{KINDS.find(([value]) => value === item.kind)?.[1] ?? item.kind}</span>
                <span>{item.coverage === "international" ? "International" : "National"}</span>
                {item.country ? <span>{item.country}</span> : null}
                {item.deadline ? <span>Échéance {formatDate(item.deadline)}</span> : null}
                {item.published_at ? (
                  <span>Publiée le {formatDateTime(item.published_at)}</span>
                ) : null}
              </div>
              {item.review_note ? (
                <p className="rounded-lg bg-black/[0.04] px-2 py-1 text-xs text-black/55">
                  Note de suivi : {item.review_note}
                </p>
              ) : null}
              {item.status === "submitted" ? (
                <div className="flex justify-end">
                  <Button variant="secondary" size="sm" onClick={() => openReview(item)}>
                    Traiter
                  </Button>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Proposer une publication" wide>
        <form onSubmit={create} className="flex flex-col gap-3">
          <Field label="Titre">
            <Input
              required
              maxLength={500}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
          </Field>
          <Field label="Lien">
            <Input
              type="url"
              required
              placeholder="https://…"
              value={draft.url}
              onChange={(event) => setDraft({ ...draft, url: event.target.value })}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <Select
                value={draft.kind}
                onChange={(event) => setDraft({ ...draft, kind: event.target.value })}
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
                onChange={(event) => setDraft({ ...draft, coverage: event.target.value })}
              >
                <option value="national">Nationale</option>
                <option value="international">Internationale</option>
              </Select>
            </Field>
            <Field label="Pays">
              <Input
                value={draft.country}
                onChange={(event) => setDraft({ ...draft, country: event.target.value })}
              />
            </Field>
            <Field label="Entité">
              <Input
                value={draft.entity}
                onChange={(event) => setDraft({ ...draft, entity: event.target.value })}
              />
            </Field>
            <Field label="Date de l'événement">
              <Input
                type="date"
                value={draft.event_date}
                onChange={(event) => setDraft({ ...draft, event_date: event.target.value })}
              />
            </Field>
            <Field label="Date limite">
              <Input
                type="date"
                value={draft.deadline}
                onChange={(event) => setDraft({ ...draft, deadline: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Résumé">
            <Textarea
              rows={3}
              value={draft.summary}
              onChange={(event) => setDraft({ ...draft, summary: event.target.value })}
            />
          </Field>

          {formError ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Envoi…" : "Envoyer pour validation"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={reviewing !== null}
        onClose={() => setReviewing(null)}
        title="Valider la publication"
      >
        {reviewing ? (
          <form onSubmit={submitReview} className="flex flex-col gap-3">
            <p className="text-sm text-black/55">{reviewing.title}</p>
            <Field label="Décision">
              <Select
                value={reviewStatus}
                onChange={(event) =>
                  setReviewStatus(event.target.value as typeof reviewStatus)
                }
              >
                <option value="published">Publier</option>
                <option value="revision">Demander une correction</option>
                <option value="rejected">Refuser</option>
              </Select>
            </Field>
            {reviewStatus === "published" ? (
              <label className="flex items-center gap-2 text-sm text-black/65">
                <input
                  type="checkbox"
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
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {reviewError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setReviewing(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Traitement…" : "Confirmer"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
