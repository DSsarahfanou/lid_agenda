import { NextResponse } from "next/server";
import { apiUnavailable, fetchApi } from "@/lib/upstream";

export async function GET() {
  const upstream = await fetchApi("/api/v1/auth/google/redirect", {
    headers: { Accept: "application/json" },
  });

  if (!upstream) return apiUnavailable();

  const payload = await upstream.json().catch(() => ({}));

  if (!upstream.ok || !payload.url) {
    return NextResponse.json(
      {
        message:
          payload.message ??
          "La connexion Google n'est pas configurée sur le serveur.",
      },
      { status: upstream.ok ? 503 : upstream.status },
    );
  }

  return NextResponse.redirect(payload.url);
}
