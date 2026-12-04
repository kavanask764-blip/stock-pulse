import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "CropConnect — From the farm, directly to your business",
    template: "%s · CropConnect"
  },
  description:
    "CropConnect is an Indian agricultural marketplace where farmers list crops and buyers negotiate directly. Verified profiles, transparent offers, transport and cold storage support.",
  keywords: [
    "agriculture marketplace",
    "farm to buyer",
    "mandi prices",
    "Indian farmers",
    "cold storage",
    "crop transport"
  ],
  openGraph: {
    title: "CropConnect — From the farm, directly to your business",
    description:
      "List crops, negotiate transparent offers, arrange transport and storage. Built for Indian farmers and buyers.",
    type: "website",
    locale: "en_IN"
  },
  icons: {
    icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icon.svg`
  }
};

export const viewport: Viewport = {
  themeColor: "#174D2B",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <AuthProvider>
          <LanguageProvider>
            <ToastProvider>
              <Header />
              <main className="flex-1">{children}</main>
              <Footer />
            </ToastProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
