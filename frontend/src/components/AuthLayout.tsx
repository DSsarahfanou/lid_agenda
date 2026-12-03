import type { ReactNode } from "react";
import Link from "next/link";
import { LidLogo } from "@/components/Logo";

const HIGHLIGHTS = [
  {
    title: "Quatre quadrants, une journée lisible",
    text: "Important, urgent, à déléguer, à abandonner : décidez vite et bien.",
  },
  {
    title: "Votre charge réelle, pas vos intentions",
    text: "Marges, trajets et disponibilités sont intégrés au calcul.",
  },
  {
    title: "Des objectifs reliés au quotidien",
    text: "Suivez ce qui avance vraiment, du court au long terme.",
  },
];

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  eyebrow,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="flex min-h-screen flex-1 flex-col lg:flex-row">
      <aside className="lid-pattern relative hidden flex-1 flex-col justify-between overflow-hidden p-10 text-white lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(700px 420px at 80% 10%, rgba(14,159,216,.55), transparent 65%)",
          }}
        />
        <div className="relative">
          <div className="inline-flex rounded-2xl bg-white/95 px-5 py-3 shadow-xl shadow-lid-blue-dark/30">
            <LidLogo height={44} priority />
          </div>
          <p className="mt-10 max-w-md font-display text-[34px] leading-[1.15] font-semibold xl:text-[40px]">
            Bien planifier chaque journée, mieux réussir son année.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
            L&apos;agenda LiD réunit vos activités, vos objectifs et votre charge
            dans un espace clair — inspiré de l&apos;agenda papier LiD.
          </p>
        </div>

        <div className="relative mt-10 grid max-w-lg gap-3">
          {HIGHLIGHTS.map((item, index) => (
            <div
              key={item.title}
              className="flex gap-3 rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm"
            >
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 text-[11px] font-bold">
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/65">
                  {item.text}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative mt-10 flex items-center justify-between text-[11px] text-white/55">
          <span>LiD Label — Leader, investis pour le Développement</span>
          <span>Cotonou · Bénin</span>
        </div>
      </aside>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <LidLogo height={54} priority />
            <div className="lid-rule mt-4 w-16 rounded-full" />
          </div>

          {eyebrow ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-lid-blue">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-1 text-[30px] font-semibold leading-tight">{title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-lid-muted">{subtitle}</p>

          <div className="lid-card lid-card-strong mt-7 p-5 sm:p-6">{children}</div>

          <div className="mt-5 text-center text-sm text-lid-muted">{footer}</div>

          <p className="mt-8 text-center text-[11px] leading-relaxed text-lid-muted/70">
            En continuant, vous acceptez que vos données soient utilisées pour
            faire fonctionner votre agenda personnel.{" "}
            <Link href="/" className="underline hover:text-lid-ink">
              En savoir plus
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
