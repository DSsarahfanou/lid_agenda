import { NextResponse } from "next/server";
import { API_URL } from "@/lib/config";

/**
 * Appelle l'API Laravel depuis une route serveur Next.js.
 * Retourne null si l'API est injoignable, afin de renvoyer une erreur lisible
 * plutôt qu'une page 500 opaque.
 */
export async function fetchApi(
  path: string,
  init: RequestInit = {},
  timeoutMs = 12_000,
): Promise<Response | null> {
  try {
    return await fetch(`${API_URL}${path}`, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    return null;
  }
}

export function apiUnavailable() {
  return NextResponse.json(
    {
      message:
        "L'API LiD Agenda est momentanément injoignable. Réessayez dans quelques secondes.",
    },
    { status: 502 },
  );
}
