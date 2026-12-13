import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import { Shell } from "@/components/shell";
import { MusicProvider } from "@/components/music";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  // Domain production, supaya URL gambar preview (OG/Twitter) jadi absolut
  // dan tidak menunjuk ke localhost saat link dibagikan.
  metadataBase: new URL("https://blokmconnect.vercel.app"),
  title: "Blok M Connect",
  description: "People, places, and moments in Blok M. Feed, explore, spot, event, circles, dan profil komunitas Blok M.",
  keywords: ["Blok M", "komunitas Jakarta Selatan", "kuliner Blok M", "event Blok M", "Melawai", "M Bloc"],
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/brand/app-icon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "Blok M Connect",
    description: "People, places, and moments in Blok M.",
    type: "website",
    locale: "id_ID",
    siteName: "Blok M Connect",
    // Gambar preview PNG dari app/opengraph-image.tsx (SVG tidak tampil di WhatsApp/Telegram).
  },
  twitter: {
    card: "summary_large_image",
    title: "Blok M Connect",
    description: "People, places, and moments in Blok M.",
    // Gambar preview PNG dari app/twitter-image.tsx.
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  colorScheme: "light dark",
  // Header ikut tema, jadi bar Chrome putih di terang dan hitam di gelap.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var q=new URLSearchParams(location.search).get('theme');var t=(q==='dark'||q==='light')?q:localStorage.getItem('bmc-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();` }} />
        <StoreProvider>
          <MusicProvider><Shell>{children}</Shell></MusicProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
