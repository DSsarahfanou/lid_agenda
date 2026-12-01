"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { Button, Field, Input } from "@/components/ui";
import { ApiError, login } from "@/lib/api";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("demo@lid-agenda.test");
  const [password, setPassword] = useState("password");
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
          : "Connexion impossible.",
      );
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Revenir à votre agenda"
      subtitle="Connectez-vous pour retrouver vos activités et vos priorités."
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link href="/register" className="font-medium text-lid-iu hover:underline">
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
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Mot de passe">
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Connexion…" : "Se connecter"}
        </Button>

        <div className="flex items-center gap-3 text-xs text-black/35">
          <span className="h-px flex-1 bg-black/10" />
          ou
          <span className="h-px flex-1 bg-black/10" />
        </div>

        <a
          href="/api/auth/google"
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-black/10 bg-white text-sm font-medium transition-colors hover:border-black/25"
        >
          <span className="grid h-4 w-4 place-items-center rounded-full bg-white text-[10px] font-bold text-[#4285F4] ring-1 ring-black/10">
            G
          </span>
          Continuer avec Google
        </a>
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
