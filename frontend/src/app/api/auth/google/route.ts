import { NextResponse } from "next/server";
import { API_URL } from "@/lib/config";

export async function GET() {
  const upstream = await fetch(`${API_URL}/api/v1/auth/google/redirect`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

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
