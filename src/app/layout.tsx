import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

// Opcional: configura la URL pública en NEXT_PUBLIC_APP_URL para enlaces absolutos/metadatos canónicos.
const metadataBase =
  process.env.NEXT_PUBLIC_APP_URL
    ? new URL(process.env.NEXT_PUBLIC_APP_URL)
    : undefined;

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: "Componentes Dashboard",
    template: "%s · Componentes Dashboard",
  },
  description:
    "Dashboard IA para dailys: cumplimiento, razones y análisis con interpretaciones automáticas.",
  applicationName: "Componentes Dashboard",
  icons: [
    { rel: "icon", url: "/favicon.ico" },
    { rel: "apple-touch-icon", url: "/apple-touch-icon.png" },
  ],
  manifest: "/site.webmanifest",
  // Buenas prácticas de prefetch/SEO ligero
  other: {
    "referrer-policy": "strict-origin-when-cross-origin",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0f" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Evita flicker/hydration warnings si luego agregas theme toggling
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${inter.variable} min-h-dvh bg-background text-foreground antialiased`}
      >
        {/* 
          Hook para providers CLIENTE (opcional):
          - ThemeProvider (next-themes)
          - Toaster (sonner)
          - Analytics
          Ejemplo: <ThemeProvider attribute="class" defaultTheme="system">{children}</ThemeProvider>
        */}
        {children}
      </body>
    </html>
  );
}
