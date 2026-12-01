export const TOKEN_COOKIE = "lid_token";

export const API_URL =
  process.env.API_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:8000";

export const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export function isProd(): boolean {
  return process.env.NODE_ENV === "production";
}
