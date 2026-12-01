import { redirect } from "next/navigation";
import { getToken } from "@/lib/server";

export default async function Home() {
  const token = await getToken();
  redirect(token ? "/app" : "/login");
}
