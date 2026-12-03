export const TOKEN_COOKIE = "lid_token";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

const LOCAL_API_URL = "http://127.0.0.1:8000";
const PRODUCTION_API_URL = "https://lid-agenda-api.onrender.com";

function isUsableUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isLocalHost(value: string): boolean {
  try {
    const { hostname } = new URL(value);
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]"
    );
  } catch {
    return false;
  }
}

/**
 * Sur Vercel, une valeur absente ou restée sur localhost ferait échouer toutes
 * les routes serveur. On retombe donc sur l'API de production déployée.
 * En local, on conserve http://127.0.0.1:8000.
 */
function resolveApiUrl(): string {
  const configured = process.env.API_URL?.trim();
  const deployed = Boolean(process.env.VERCEL);

  const value =
    isUsableUrl(configured) && !(deployed && isLocalHost(configured))
      ? configured
      : deployed
        ? PRODUCTION_API_URL
        : LOCAL_API_URL;

  return value.replace(/\/+$/, "");
}

export const API_URL = resolveApiUrl();

export function isProd(): boolean {
  return process.env.NODE_ENV === "production";
}
