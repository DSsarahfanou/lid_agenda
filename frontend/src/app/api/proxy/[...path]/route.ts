import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/lib/config";
import { authHeaders, getToken } from "@/lib/server";

type Context = { params: Promise<{ path: string[] }> };

const BODYLESS = new Set(["GET", "HEAD"]);

async function proxy(request: NextRequest, context: Context) {
  const token = await getToken();

  if (!token) {
    return NextResponse.json({ message: "Non authentifié." }, { status: 401 });
  }

  const { path } = await context.params;
  const search = new URL(request.url).search;
  const target = `${API_URL}/api/v1/${path.join("/")}${search}`;

  const headers = new Headers(authHeaders(token));
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  const body = BODYLESS.has(request.method)
    ? undefined
    : await request.arrayBuffer();

  let upstream: Response;

  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return NextResponse.json(
      { message: "Le serveur LiD-Agenda est injoignable." },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  for (const header of ["content-type", "content-disposition"]) {
    const value = upstream.headers.get(header);
    if (value) responseHeaders.set(header, value);
  }

  if (upstream.status === 204) {
    return new NextResponse(null, { status: 204, headers: responseHeaders });
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
