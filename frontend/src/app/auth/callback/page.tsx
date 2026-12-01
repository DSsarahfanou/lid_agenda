"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";

export default function GoogleCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const message = params.get("error");

    if (message) {
      setError(message);
      return;
    }

    if (!code) {
      setError("Code de connexion manquant.");
      return;
    }

    let cancelled = false;

    fetch("/api/auth/google/exchange", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    })
      .then(async (response) => {
        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.message ?? "Connexion Google impossible.");
        }
        if (!cancelled) {
          router.replace("/app");
          router.refresh();
        }
      })
      .catch((cause: Error) => {
        if (!cancelled) setError(cause.message);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="lid-card w-full max-w-sm p-6 text-center">
        {error ? (
          <>
            <p className="text-sm font-semibold text-red-700">{error}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Link href="/login">
                <Button variant="secondary">Retour à la connexion</Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <span className="mx-auto block h-6 w-6 animate-spin rounded-full border-2 border-black/15 border-t-lid-iu" />
            <p className="mt-4 text-sm text-black/60">
              Finalisation de la connexion Google…
            </p>
          </>
        )}
      </div>
    </div>
  );
}
