import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import { Shell } from "@/components/shell";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });

export const metadata: Metadata = {
  title: "Blok M Connect",
  description: "People, places, and moments in Blok M. Feed, explore, spot, event, circles, dan profil komunitas Blok M.",
  keywords: ["Blok M", "komunitas Jakarta Selatan", "kuliner Blok M", "event Blok M", "Melawai", "M Bloc"],
  openGraph: {
    title: "Blok M Connect",
    description: "People, places, and moments in Blok M.",
    type: "website",
    locale: "id_ID",
    siteName: "Blok M Connect",
  },
  twitter: { card: "summary", title: "Blok M Connect", description: "People, places, and moments in Blok M." },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF7EA",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body>
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
