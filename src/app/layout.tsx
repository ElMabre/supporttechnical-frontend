import * as React from "react";
import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const DevBreakUiToggle =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_API_MODE !== "http"
    ? dynamic(() =>
        import("@/components/dev/break-ui-toggle").then(
          (mod) => mod.BreakUiToggle
        )
      )
    : null;

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "SupportTechnical",
    template: "%s · SupportTechnical",
  },
  description:
    "Servicio técnico profesional en mantención, diagnóstico y reparación de computadores, notebooks y consolas con evidencia fotográfica Antes y Después y garantía.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://supporttechnical.cl"
  ),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-CL"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans antialiased">
        {children}
        <Toaster position="bottom-right" richColors closeButton />
        {DevBreakUiToggle ? (
          <React.Suspense fallback={null}>
            <DevBreakUiToggle />
          </React.Suspense>
        ) : null}
      </body>
    </html>
  );
}
