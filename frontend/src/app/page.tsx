import Image from "next/image";
import Link from "next/link";
import { LidLabelLogo, LidLogo } from "@/components/Logo";
import { getToken } from "@/lib/server";
import {
  IconArrowRight,
  IconCalendar,
  IconChart,
  IconCheck,
  IconGauge,
  IconGlobe,
  IconSparkles,
  IconTarget,
} from "@/components/Icons";

const FEATURES = [
  {
    icon: IconCheck,
    title: "Les quatre quadrants LiD",
    text: "Important & urgent, important pas urgent, urgent pas important, ni l'un ni l'autre : chaque activité trouve sa place.",
  },
  {
    icon: IconCalendar,
    title: "Agenda jour, semaine, mois",
    text: "Une vue d'ensemble nette, des créneaux lisibles et une création d'activité en quelques secondes.",
  },
  {
    icon: IconGauge,
    title: "Charge et capacité",
    text: "Marges, trajets et disponibilités sont comptés. Vous voyez le dépassement avant qu'il n'arrive.",
  },
  {
    icon: IconTarget,
    title: "Objectifs reliés",
    text: "Progression manuelle ou calculée depuis vos activités, du court au long terme.",
  },
  {
    icon: IconChart,
    title: "Bilan et imprévus",
    text: "Ce qui a été fait, ce qui a bougé, ce qui reste imprévu — pour décider du lendemain.",
  },
  {
    icon: IconGlobe,
    title: "Publications vérifiées",
    text: "Opportunités, formations et programmes utiles, proposés puis validés par la communauté.",
  },
];

const QUADRANTS = [
  { label: "Important & urgent", color: "#c62828", action: "Faire maintenant" },
  { label: "Important, pas urgent", color: "#0a3a9a", action: "Planifier" },
  { label: "Urgent, pas important", color: "#b87d00", action: "Déléguer" },
  { label: "Ni important ni urgent", color: "#178a53", action: "Abandonner" },
];

const MOCK_TASKS = [
  { time: "09:00", title: "Rédiger la note de veille", color: "#0a3a9a", state: "En cours" },
  { time: "11:30", title: "Point partenaires", color: "#c62828", state: "À faire" },
  { time: "14:00", title: "Relancer la formatrice", color: "#b87d00", state: "Délégué" },
  { time: "16:30", title: "Bilan de la semaine", color: "#178a53", state: "Planifié" },
];

export default async function Home() {
  const token = await getToken();
  const primaryHref = token ? "/app" : "/register";
  const primaryLabel = token ? "Ouvrir mon agenda" : "Créer mon agenda";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-lid-ink/8 bg-lid-paper/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <LidLogo height={36} priority />
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-lid-ink/70 lg:flex">
            <a href="#methode" className="hover:text-lid-blue">
              La méthode
            </a>
            <a href="#fonctionnalites" className="hover:text-lid-blue">
              Fonctionnalités
            </a>
            <a href="#agenda-papier" className="hover:text-lid-blue">
              L&apos;agenda papier
            </a>
          </nav>
          <div className="flex items-center gap-2">
            {!token ? (
              <Link
                href="/login"
                className="hidden h-9 items-center rounded-lg px-3 text-sm font-semibold text-lid-ink/70 hover:text-lid-blue sm:inline-flex"
              >
                Se connecter
              </Link>
            ) : null}
            <Link
              href={primaryHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-lid-blue px-4 text-sm font-semibold text-white shadow-sm shadow-lid-blue/25 transition-colors hover:bg-lid-blue-dark"
            >
              {primaryLabel}
              <IconArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-lid-blue/15 bg-white/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-lid-blue">
                <IconSparkles size={14} />
                L&apos;agenda LiD, en version numérique
              </span>
              <h1 className="mt-5 max-w-xl text-[40px] leading-[1.05] font-semibold sm:text-[52px]">
                Bien planifier chaque journée,{" "}
                <span className="text-lid-blue">mieux réussir son année.</span>
              </h1>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-lid-muted sm:text-base">
                Vos activités, vos objectifs et votre charge réelle dans un seul
                espace. Une méthode simple, inspirée de l&apos;agenda papier LiD,
                pensée pour les journées bien remplies.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={primaryHref}
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-lid-blue px-6 text-[15px] font-semibold text-white shadow-lg shadow-lid-blue/25 transition-colors hover:bg-lid-blue-dark"
                >
                  {primaryLabel}
                  <IconArrowRight size={17} />
                </Link>
                {!token ? (
                  <Link
                    href="/login"
                    className="inline-flex h-12 items-center rounded-xl border border-lid-ink/12 bg-white px-6 text-[15px] font-semibold text-lid-ink transition-colors hover:border-lid-blue/40 hover:text-lid-blue"
                  >
                    J&apos;ai déjà un compte
                  </Link>
                ) : null}
              </div>
              <p className="mt-4 text-xs text-lid-muted">
                Gratuit · Sans installation · Données personnelles protégées
              </p>

              <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-lid-ink/10 pt-5">
                {[
                  ["4", "quadrants de décision"],
                  ["3", "vues d'agenda"],
                  ["1", "espace pour tout suivre"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <dt className="font-display text-2xl font-semibold text-lid-blue">
                      {value}
                    </dt>
                    <dd className="mt-0.5 text-[11px] leading-tight text-lid-muted">
                      {label}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Aperçu produit */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div
                className="absolute -inset-4 -z-10 rounded-[2rem] opacity-70 blur-2xl"
                style={{
                  background:
                    "radial-gradient(60% 60% at 60% 30%, rgba(14,159,216,.28), transparent 70%)",
                }}
              />
              <div className="overflow-hidden rounded-2xl border border-lid-ink/10 bg-white shadow-2xl shadow-lid-ink/15">
                <div className="flex items-center justify-between bg-lid-blue px-4 py-3 text-white">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/15">
                      <IconCalendar size={15} />
                    </span>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.14em] text-white/65">
                        Mardi 1 décembre
                      </p>
                      <p className="text-sm font-semibold">Ma journée</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold">
                    4 activités
                  </span>
                </div>
                <div className="space-y-2 p-3.5">
                  {MOCK_TASKS.map((task) => (
                    <div
                      key={task.title}
                      className="flex items-center gap-3 rounded-lg border border-lid-ink/8 bg-lid-cream/70 px-3 py-2.5"
                      style={{ borderLeft: `3px solid ${task.color}` }}
                    >
                      <span className="w-10 text-[11px] font-semibold tabular-nums text-lid-muted">
                        {task.time}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium">
                          {task.title}
                        </p>
                        <p className="text-[10px] text-lid-muted">{task.state}</p>
                      </div>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: task.color }}
                      />
                    </div>
                  ))}
                  <div className="mt-3 grid grid-cols-4 gap-1.5">
                    {QUADRANTS.map((quadrant) => (
                      <div
                        key={quadrant.label}
                        className="rounded-lg bg-white px-1.5 py-2 text-center"
                        style={{ borderTop: `2px solid ${quadrant.color}` }}
                      >
                        <p className="text-lg font-semibold tabular-nums text-lid-ink">
                          {quadrant.label.includes("pas") ? "2" : "1"}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center justify-between rounded-lg bg-lid-blue-soft px-3 py-2">
                    <span className="text-[11px] font-semibold text-lid-blue">
                      Charge de la semaine
                    </span>
                    <span className="text-[11px] font-bold text-lid-blue">
                      62 %
                    </span>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-3 hidden rounded-xl border border-lid-ink/10 bg-white px-3.5 py-2.5 shadow-lg sm:block">
                <p className="text-[10px] uppercase tracking-[0.12em] text-lid-muted">
                  Objectif du mois
                </p>
                <p className="mt-0.5 text-sm font-semibold">
                  Publier 2 articles
                </p>
                <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-lid-ink/10">
                  <div className="h-full w-2/3 rounded-full bg-lid-green" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bandeau méthode */}
        <section id="methode" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lid-blue">
                La méthode LiD
              </p>
              <h2 className="mt-1 text-3xl font-semibold">
                Une décision claire pour chaque activité
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-lid-muted">
              Le quadrant ne sert pas à tout faire : il sert à choisir. Faire,
              planifier, déléguer ou abandonner — sans culpabilité.
            </p>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {QUADRANTS.map((quadrant, index) => (
              <div
                key={quadrant.label}
                className="lid-card relative overflow-hidden p-4"
                style={{ borderTop: `4px solid ${quadrant.color}` }}
              >
                <span className="font-display text-3xl font-semibold text-lid-ink/15">
                  0{index + 1}
                </span>
                <p className="mt-1 text-sm font-semibold">{quadrant.label}</p>
                <p
                  className="mt-2 text-xs font-semibold uppercase tracking-[0.1em]"
                  style={{ color: quadrant.color }}
                >
                  {quadrant.action}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Fonctionnalités */}
        <section
          id="fonctionnalites"
          className="border-y border-lid-ink/8 bg-white/45"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lid-blue">
                Tout au même endroit
              </p>
              <h2 className="mt-1 text-3xl font-semibold">
                Un agenda qui suit votre vraie semaine
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-lid-muted">
                Pas de fonctionnalités décoratives : chaque écran sert à décider,
                planifier ou faire le point.
              </p>
            </div>

            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="lid-card p-5">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-lid-blue-soft text-lid-blue">
                      <Icon size={19} />
                    </span>
                    <h3 className="mt-3 text-[15px] font-semibold">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-lid-muted">
                      {feature.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Agenda papier */}
        <section id="agenda-papier" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="relative mx-auto w-full max-w-sm">
              <div className="overflow-hidden rounded-2xl border border-lid-ink/10 shadow-2xl shadow-lid-ink/20">
                <Image
                  src="/brand/agenda-cover.jpg"
                  alt="Couverture de l'agenda papier LiD 2026"
                  width={900}
                  height={1200}
                  className="h-auto w-full"
                />
              </div>
              <div className="absolute -bottom-4 -right-2 rounded-xl border border-lid-ink/10 bg-white px-4 py-3 shadow-lg">
                <LidLabelLogo height={30} />
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.12em] text-lid-muted">
                  Édition 2026
                </p>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lid-blue">
                L&apos;esprit de l&apos;agenda papier
              </p>
              <h2 className="mt-1 text-3xl font-semibold">
                La même rigueur, sans les pages perdues
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-lid-muted">
                L&apos;agenda LiD accompagne depuis des années celles et ceux qui
                veulent reprendre la main sur leur temps. La version numérique
                reprend ses repères — la journée, la semaine, le bilan — et y
                ajoute la puissance du calcul et de la recherche.
              </p>

              <ul className="mt-6 flex flex-col gap-3">
                {[
                  "Une page par jour, comme dans l'agenda papier.",
                  "Des quadrants de décision toujours visibles.",
                  "Le bilan de la semaine en un coup d'œil.",
                  "Vos données restent les vôtres, exportables à tout moment.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lid-green/10 text-lid-green">
                      <IconCheck size={13} />
                    </span>
                    <span className="text-lid-ink/80">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={primaryHref}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-lid-blue px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-lid-blue-dark"
                >
                  {primaryLabel}
                  <IconArrowRight size={16} />
                </Link>
                <a
                  href="mailto:lid.agenda@yahoo.fr"
                  className="inline-flex h-11 items-center rounded-xl border border-lid-ink/12 bg-white px-5 text-sm font-semibold text-lid-ink transition-colors hover:border-lid-blue/40 hover:text-lid-blue"
                >
                  Nous contacter
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
          <div className="lid-pattern relative overflow-hidden rounded-2xl px-6 py-10 text-white sm:px-10 sm:py-12">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  "radial-gradient(520px 300px at 85% 10%, rgba(14,159,216,.6), transparent 70%)",
              }}
            />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-3xl font-semibold leading-tight">
                  Votre prochaine journée commence ici.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  Créez votre espace en moins d&apos;une minute. Vos activités,
                  objectifs et disponibilités vous attendent.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={primaryHref}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-lid-blue shadow-sm transition-colors hover:bg-white/90"
                >
                  {primaryLabel}
                  <IconArrowRight size={16} />
                </Link>
                {!token ? (
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center rounded-xl border border-white/30 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    Se connecter
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-lid-ink/8 bg-white/50">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-lid-muted sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <LidLogo height={28} />
            <span>© {new Date().getFullYear()} LiD Agenda</span>
          </div>
          <p className="max-w-md leading-relaxed">
            LiD Label — Leader, investis pour le Développement. Coaching,
            formations et accompagnement psychologique. Cotonou, Bénin.
          </p>
          <div className="flex gap-4">
            <a href="mailto:lid.agenda@yahoo.fr" className="hover:text-lid-blue">
              lid.agenda@yahoo.fr
            </a>
            <Link href="/login" className="hover:text-lid-blue">
              Connexion
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
