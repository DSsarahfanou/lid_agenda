"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  ProgressBar,
  SectionTitle,
  Spinner,
  Stat,
} from "@/components/ui";
import { api } from "@/lib/api";
import {
  addDaysISO,
  formatDate,
  minutesToHours,
  todayISO,
} from "@/lib/format";
import type { ChargeResult } from "@/lib/types";
import {
  IconAlert,
  IconCheck,
  IconClock,
  IconGauge,
} from "@/components/Icons";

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
  }, [from, to]);

  useEffect(() => {
    const handler = () => void load();
    window.addEventListener("lid:data-changed", handler);
    return () => window.removeEventListener("lid:data-changed", handler);
  }, [load]);

  const ratio =
    data?.capacity && data.capacity > 0
      ? Math.min(100, Math.round((data.total / data.capacity) * 100))
      : null;
  const rawRatio =
    data?.capacity && data.capacity > 0
      ? Math.round((data.total / data.capacity) * 100)
      : null;

  const barColor =
    rawRatio === null
      ? "#0a3a9a"
      : rawRatio > 100
        ? "#c62828"
        : rawRatio > 85
          ? "#b87d00"
          : "#178a53";

  function range(days: number) {
    setFrom(today);
    setTo(addDaysISO(today, days - 1));
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Analyse"
        title="Charge"
        subtitle="Comparez le temps engagé à votre capacité disponible, marges et trajets inclus."
      />

      <Card className="flex flex-wrap items-end gap-3 p-3 sm:p-4">
        <Field label="Du" className="w-40">
          <Input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </Field>
        <Field label="Au" className="w-40">
          <Input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </Field>
        <Button variant="secondary" onClick={() => void load()} loading={loading}>
          Recalculer
        </Button>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button variant="quiet" size="sm" onClick={() => range(7)}>
            7 jours
          </Button>
          <Button variant="quiet" size="sm" onClick={() => range(30)}>
            30 jours
          </Button>
          <Button variant="quiet" size="sm" onClick={() => range(90)}>
            90 jours
          </Button>
        </div>
      </Card>

      {loading ? <Spinner label="Calcul de la charge…" /> : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
        >
          {error}
        </p>
      ) : null}

      {data && !loading ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Temps engagé"
              value={minutesToHours(data.total)}
              hint={`${formatDate(data.from)} → ${formatDate(data.to)}`}
              color={barColor}
              icon={<IconClock size={15} />}
            />
            <Stat
              label="Capacité"
              value={
                data.capacity != null
                  ? minutesToHours(data.capacity)
                  : "Non renseignée"
              }
              hint="Selon vos disponibilités"
              color="#0a3a9a"
              icon={<IconGauge size={15} />}
            />
            <Stat
              label="Dépassement"
              value={data.excess != null ? minutesToHours(data.excess) : "—"}
              hint={rawRatio !== null ? `${rawRatio} % de la capacité` : undefined}
              color={data.excess ? "#c62828" : "#178a53"}
              icon={<IconAlert size={15} />}
            />
            <Stat
              label="Activités incomplètes"
              value={data.missing}
              hint="Sans durée estimée"
              color={data.missing ? "#b87d00" : "#178a53"}
              icon={<IconCheck size={15} />}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <Card className="p-5">
              <SectionTitle
                title="Utilisation de la capacité"
                action={
                  <span
                    className="font-display text-lg font-semibold tabular-nums"
                    style={{ color: barColor }}
                  >
                    {rawRatio !== null ? `${rawRatio}%` : "—"}
                  </span>
                }
              />
              <ProgressBar
                value={ratio ?? 0}
                color={barColor}
                className="h-3"
              />
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-lid-ink/8 bg-white/60 px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-lid-muted">
                    Non réparties
                  </p>
                  <p className="mt-0.5 font-display text-xl font-semibold tabular-nums">
                    {data.unallocated}
                  </p>
                  <p className="text-[11px] leading-tight text-lid-muted">
                    activité(s) à cheval hors période
                  </p>
                </div>
                <div className="rounded-lg border border-lid-ink/8 bg-white/60 px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-lid-muted">
                    Écarts d&apos;horaires
                  </p>
                  <p className="mt-0.5 font-display text-xl font-semibold tabular-nums">
                    {data.mismatches}
                  </p>
                  <p className="text-[11px] leading-tight text-lid-muted">
                    durée déclarée ≠ créneau
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-lid-ink/8 pt-3 text-[11px] text-lid-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-lid-green" /> Moins de
                  85 %
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-lid-yellow" /> 85 à 100
                  %
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-lid-red" /> Au-delà de
                  la capacité
                </span>
              </div>
            </Card>

            <div className="flex flex-col gap-4">
              <Card className="p-5">
                <SectionTitle title="Lecture rapide" />
                <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-lid-ink/75">
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lid-blue" />
                    {rawRatio === null
                      ? "Renseignez vos disponibilités pour obtenir une capacité fiable."
                      : rawRatio > 100
                        ? "Votre semaine est surchargée : déplacez ou déléguez avant que la marge ne disparaisse."
                        : rawRatio > 85
                          ? "Vous approchez de votre limite : gardez une marge pour les imprévus."
                          : "Votre charge reste soutenable. Vous pouvez encore planifier sereinement."}
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lid-green" />
                    Les trajets et temps de supervision sont déjà inclus dans le
                    total.
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lid-yellow" />
                    {data.missing === 0
                      ? "Toutes vos activités ont une durée estimée."
                      : `${data.missing} activité(s) sans durée faussent encore le calcul.`}
                  </li>
                </ul>
              </Card>

              {data.capacity === null ? (
                <Card className="border-lid-yellow/30 bg-lid-yellow/[0.06] p-4">
                  <p className="text-sm leading-relaxed text-lid-ink/80">
                    Renseignez vos disponibilités dans les{" "}
                    <a
                      href="/app/settings"
                      className="font-semibold text-lid-blue underline"
                    >
                      réglages
                    </a>{" "}
                    pour obtenir une capacité et un dépassement fiables.
                  </p>
                </Card>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
