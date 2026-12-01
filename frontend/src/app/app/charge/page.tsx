"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, Field, Input, Spinner, Stat } from "@/components/ui";
import { api } from "@/lib/api";
import { addDaysISO, formatDate, minutesToHours, todayISO } from "@/lib/format";
import type { ChargeResult } from "@/lib/types";

export default function ChargePage() {
  const today = todayISO();
  const [from, setFrom] = useState(addDaysISO(today, -7));
  const [to, setTo] = useState(addDaysISO(today, 21));
  const [data, setData] = useState<ChargeResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api<ChargeResult>(`/charge?from=${from}&to=${to}`);
      setData(response);
    } catch {
      setError("Calcul de charge impossible. Vérifiez la plage de dates.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const ratio =
    data?.capacity && data.capacity > 0
      ? Math.min(100, Math.round((data.total / data.capacity) * 100))
      : null;

  const barColor =
    ratio === null ? "#4672b9" : ratio > 100 ? "#b3261e" : ratio > 85 ? "#a66518" : "#287d70";

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Charge</h1>
        <p className="mt-1 text-sm text-black/50">
          Comparez le temps engagé à votre capacité disponible, marges et trajets
          inclus.
        </p>
      </header>

      <Card className="flex flex-wrap items-end gap-3 p-4">
        <Field label="Du" className="w-40">
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="Au" className="w-40">
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
        <Button variant="secondary" onClick={() => void load()} disabled={loading}>
          Recalculer
        </Button>
        <div className="ml-auto flex gap-2">
          <Button
            variant="quiet"
            size="sm"
            onClick={() => {
              setFrom(today);
              setTo(addDaysISO(today, 6));
            }}
          >
            7 jours
          </Button>
          <Button
            variant="quiet"
            size="sm"
            onClick={() => {
              setFrom(today);
              setTo(addDaysISO(today, 29));
            }}
          >
            30 jours
          </Button>
        </div>
      </Card>

      {loading ? <Spinner label="Calcul en cours…" /> : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Temps engagé"
              value={minutesToHours(data.total)}
              hint={`${formatDate(data.from)} → ${formatDate(data.to)}`}
              color={barColor}
            />
            <Stat
              label="Capacité"
              value={data.capacity != null ? minutesToHours(data.capacity) : "Non renseignée"}
              hint="Selon vos disponibilités"
            />
            <Stat
              label="Dépassement"
              value={data.excess != null ? minutesToHours(data.excess) : "—"}
              hint={ratio !== null ? `${ratio}% de la capacité` : undefined}
              color={data.excess ? "#b3261e" : undefined}
            />
            <Stat
              label="Activités incomplètes"
              value={data.missing}
              hint="Sans durée estimée"
            />
          </div>

          <Card>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">
                Utilisation de la capacité
              </h2>
              <span className="text-sm font-semibold tabular-nums" style={{ color: barColor }}>
                {ratio !== null ? `${ratio}%` : "—"}
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-black/10">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${ratio ?? 0}%`, backgroundColor: barColor }}
              />
            </div>
            <div className="mt-3 grid gap-2 text-xs text-black/50 sm:grid-cols-2">
              <p>
                <strong className="text-black/70">{data.unallocated}</strong> activité(s)
                à cheval hors période ou non réparties.
              </p>
              <p>
                <strong className="text-black/70">{data.mismatches}</strong> écart(s)
                entre durée déclarée et horaires.
              </p>
            </div>
          </Card>

          {data.capacity === null ? (
            <Card className="border-lid-piu/40 bg-lid-piu/[0.06]">
              <p className="text-sm text-black/70">
                Renseignez vos disponibilités dans les réglages pour obtenir une
                capacité et un dépassement fiables.
              </p>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
