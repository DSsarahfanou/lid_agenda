"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { GoogleButton } from "@/components/GoogleButton";
import { Button, Field, Input } from "@/components/ui";
import { ApiError, login } from "@/lib/api";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const demo = process.env.NODE_ENV === "development";
  const [email, setEmail] = useState(demo ? "demo@lid-agenda.test" : "");
  const [password, setPassword] = useState(demo ? "password" : "");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      await login({ email, password });
      router.replace(params.get("next") || "/app");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.firstError("email") ?? cause.message
          : "Connexion impossible. Vérifiez votre connexion.",
      );
      setPending(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Bon retour"
      title="Revenir à votre agenda"
      subtitle="Connectez-vous pour retrouver vos activités et vos priorités."
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link
            href="/register"
            className="font-semibold text-lid-blue hover:underline"
          >
            Créer un compte
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Adresse email">
          <Input
            type="email"
            autoComplete="email"
            required
            autoFocus
            placeholder="vous@exemple.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Mot de passe">
          <div className="relative">
            <Input
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              required
              className="pr-16"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              onClick={() => setVisible((value) => !value)}
              className="absolute inset-y-0 right-2 my-auto h-7 rounded-md px-2 text-[11px] font-semibold text-lid-muted hover:bg-lid-ink/5"
              aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            >
              {visible ? "Masquer" : "Afficher"}
            </button>
          </div>
        </Field>

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
          >
            <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-lid-red text-[10px] font-bold text-white">
              !
            </span>
            {error}
          </p>
        ) : null}

        <Button type="submit" className="mt-1 w-full" size="lg" loading={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>

        <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.12em] text-lid-muted/70">
          <span className="h-px flex-1 bg-lid-ink/10" />
          ou
          <span className="h-px flex-1 bg-lid-ink/10" />
        </div>

        <GoogleButton label="Continuer avec Google" />
      </form>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
