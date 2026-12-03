"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { GoogleButton } from "@/components/GoogleButton";
import { Button, Field, Input } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { ApiError, currentTimezone, register } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmation: "",
  });
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (form.password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    if (form.password !== form.confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setPending(true);

    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        password_confirmation: form.confirmation,
        timezone: currentTimezone(),
      });
      toast.success("Votre espace est prêt. Bienvenue !");
      router.replace("/app");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.firstError() ?? cause.message
          : "Inscription impossible. Vérifiez votre connexion.",
      );
      setPending(false);
    }
  }

  const strength =
    form.password.length === 0
      ? 0
      : Math.min(
          4,
          (form.password.length >= 8 ? 1 : 0) +
            (/[A-Z]/.test(form.password) ? 1 : 0) +
            (/[0-9]/.test(form.password) ? 1 : 0) +
            (/[^A-Za-z0-9]/.test(form.password) ? 1 : 0),
        );

  return (
    <AuthLayout
      eyebrow="Première visite"
      title="Créer votre espace"
      subtitle="Un compte personnel pour vos activités, objectifs et disponibilités."
      footer={
        <>
          Déjà inscrit ?{" "}
          <Link
            href="/login"
            className="font-semibold text-lid-blue hover:underline"
          >
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Nom complet">
          <Input
            required
            autoComplete="name"
            autoFocus
            placeholder="Prénom Nom"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
          />
        </Field>
        <Field label="Adresse email">
          <Input
            type="email"
            required
            autoComplete="email"
            placeholder="vous@exemple.com"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
          />
        </Field>
        <Field label="Mot de passe" hint="8 caractères minimum.">
          <div className="relative">
            <Input
              type={visible ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              className="pr-16"
              value={form.password}
              onChange={(event) => update("password", event.target.value)}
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
          {form.password ? (
            <div className="mt-1 flex gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    strength >= level
                      ? strength <= 2
                        ? "bg-lid-yellow"
                        : "bg-lid-green"
                      : "bg-lid-ink/10"
                  }`}
                />
              ))}
            </div>
          ) : null}
        </Field>
        <Field
          label="Confirmer le mot de passe"
          error={
            form.confirmation && form.confirmation !== form.password
              ? "Les mots de passe ne correspondent pas."
              : null
          }
        >
          <Input
            type={visible ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={form.confirmation}
            onChange={(event) => update("confirmation", event.target.value)}
          />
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
          {pending ? "Création…" : "Créer mon compte"}
        </Button>

        <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.12em] text-lid-muted/70">
          <span className="h-px flex-1 bg-lid-ink/10" />
          ou
          <span className="h-px flex-1 bg-lid-ink/10" />
        </div>

        <GoogleButton label="S'inscrire avec Google" />
      </form>
    </AuthLayout>
  );
}
