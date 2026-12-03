import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { ConfirmProvider } from "@/components/Confirm";
import { ToastProvider } from "@/components/Toast";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "LiD Agenda — Bien planifier chaque journée",
    template: "%s · LiD Agenda",
  },
  description:
    "L'agenda numérique LiD : quadrants important/urgent, objectifs, charge, bilan et publications. Bien planifier chaque journée et mieux réussir son année.",
  applicationName: "LiD Agenda",
  keywords: [
    "agenda",
    "planification",
    "gestion du temps",
    "LiD",
    "objectifs",
    "Bénin",
  ],
  appleWebApp: {
    capable: true,
    title: "LiD Agenda",
    statusBarStyle: "default",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "LiD Agenda",
    title: "LiD Agenda — Bien planifier chaque journée",
    description:
      "Quatre quadrants, une journée lisible : important, urgent, délégation et bilan.",
    images: ["/brand/agenda-cover.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a3a9a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ToastProvider>
          <ConfirmProvider>{children}</ConfirmProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
