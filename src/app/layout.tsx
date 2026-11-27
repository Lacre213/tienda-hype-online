import type { Metadata, Viewport } from "next";
import { Anton, Archivo, Bagel_Fat_One, Nunito } from "next/font/google";
import "./globals.css";

const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"], display: "swap" });
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], display: "swap" });
const bagel = Bagel_Fat_One({ variable: "--font-bagel", weight: "400", subsets: ["latin"], display: "swap" });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "HYPE", template: "%s · HYPE" },
  description: "Sneakers, ropa y accesorios. Catálogo seleccionado y búsqueda por fotografía: envíanos una foto y lo buscamos por ti.",
  openGraph: {
    type: "website",
    siteName: "HYPE",
    locale: "es_MX",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${anton.variable} ${archivo.variable} ${bagel.variable} ${nunito.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
