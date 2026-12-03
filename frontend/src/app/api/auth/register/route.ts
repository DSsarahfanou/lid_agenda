import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_MAX_AGE, TOKEN_COOKIE, isProd } from "@/lib/config";
import { apiUnavailable, fetchApi } from "@/lib/upstream";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  const upstream = await fetchApi("/api/v1/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });

  if (!upstream) return apiUnavailable();

  const payload = await upstream.json().catch(() => ({}));

  if (!upstream.ok) {
    return NextResponse.json(payload, { status: upstream.status });
  }

  const store = await cookies();
  store.set(TOKEN_COOKIE, payload.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd(),
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });

  return NextResponse.json({
    user: payload.user,
    settings: payload.settings,
  });
}
