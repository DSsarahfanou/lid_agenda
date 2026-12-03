import { NextResponse } from "next/server";
import { API_URL } from "@/lib/config";

export const dynamic = "force-dynamic";

/**
 * Diagnostic public : vérifie que le frontend Vercel arrive bien à joindre
 * l'API Laravel. Utile après un déploiement ou pour une sonde de disponibilité.
 */
export async function GET() {
  const started = Date.now();
  let reachable = false;
  let apiStatus = 0;

  try {
    const response = await fetch(`${API_URL}/api/v1/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    apiStatus = response.status;
    reachable = response.ok;
  } catch {
    reachable = false;
  }

  return NextResponse.json(
    {
      ok: reachable,
      frontend: "ok",
      api: {
        configured: Boolean(process.env.API_URL?.trim()),
        reachable,
        status: apiStatus,
        url: API_URL,
      },
      latencyMs: Date.now() - started,
    },
    { status: reachable ? 200 : 503 },
  );
}
