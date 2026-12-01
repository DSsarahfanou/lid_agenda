import type { ReactNode } from "react";

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-lid-ink p-10 text-white lg:flex">
        <div
          className="absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-40 blur-2xl"
          style={{ background: "radial-gradient(circle, #b72e63, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full opacity-40 blur-2xl"
          style={{ background: "radial-gradient(circle, #287d70, transparent 70%)" }}
        />
        <div className="relative">
          <div className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-sm">
              LiD
            </span>
            LiD Agenda
          </div>
          <p className="mt-10 max-w-md text-3xl font-semibold leading-snug">
            Clarifiez vos priorités, protégez votre temps, mesurez votre charge.
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            Quatre quadrants, une journée lisible : important, urgent, délégation
            et bilan. Vos activités, objectifs et disponibilités au même endroit.
          </p>
        </div>
        <div className="relative grid max-w-md grid-cols-2 gap-3 text-xs text-white/70">
          {[
            ["#b72e63", "Important & urgent"],
            ["#4672b9", "Important, pas urgent"],
            ["#a66518", "Urgent, pas important"],
            ["#287d70", "Ni l'un ni l'autre"],
          ].map(([color, label]) => (
            <div
              key={label}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
            </div>
          ))}
        </div>
      </aside>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-lid-ink text-xs font-semibold text-white">
              LiD
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-black/50">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <div className="mt-6 text-sm text-black/50">{footer}</div>
        </div>
      </main>
    </div>
  );
}
