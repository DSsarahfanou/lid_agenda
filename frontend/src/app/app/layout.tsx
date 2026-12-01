import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { API_URL } from "@/lib/config";
import { authHeaders, getToken } from "@/lib/server";
import type { Settings, User } from "@/lib/types";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = await getToken();

  if (!token) {
    redirect("/login");
  }

  const response = await fetch(`${API_URL}/api/v1/auth/me`, {
    headers: authHeaders(token),
    cache: "no-store",
  }).catch(() => null);

  if (!response || !response.ok) {
    redirect("/login");
  }

  const payload = (await response.json()) as { user: User; settings: Settings };

  return (
    <AppShell user={payload.user} settings={payload.settings}>
      {children}
    </AppShell>
  );
}
