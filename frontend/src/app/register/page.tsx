"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { Button, Field, Input } from "@/components/ui";
import { ApiError, currentTimezone, register } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmation: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        password_confirmation: form.confirmation,
        timezone: currentTimezone(),
      });
      router.replace("/app");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.firstError() ?? cause.message
          : "Inscription impossible.",
      );
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Créer votre espace"
      subtitle="Un compte personnel pour vos activités, objectifs et disponibilités."
      footer={
        <>
          Déjà inscrit ?{" "}
          <Link href="/login" className="font-medium text-lid-iu hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Nom">
          <Input
            required
            autoComplete="name"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
          />
        </Field>
        <Field label="Adresse email">
          <Input
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
          />
        </Field>
        <Field label="Mot de passe" hint="8 caractères minimum.">
          <Input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
          />
        </Field>
        <Field label="Confirmer le mot de passe">
          <Input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.confirmation}
            onChange={(event) => update("confirmation", event.target.value)}
          />
        </Field>

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Création…" : "Créer mon compte"}
        </Button>

        <a
          href="/api/auth/google"
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-black/10 bg-white text-sm font-medium transition-colors hover:border-black/25"
        >
          <span className="grid h-4 w-4 place-items-center rounded-full bg-white text-[10px] font-bold text-[#4285F4] ring-1 ring-black/10">
            G
          </span>
          S&apos;inscrire avec Google
        </a>
      </form>
    </AuthLayout>
  );
}
