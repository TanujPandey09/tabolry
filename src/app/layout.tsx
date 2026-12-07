import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Lora } from "next/font/google";
import { Toaster } from "sonner";
import { MarketingAnalyticsProvider } from "@/components/analytics/marketing-analytics-provider";
import { PwaRuntimeBridge } from "@/components/pwa/pwa-manager";
import { SmoothScroll } from "@/components/ui/smooth-scroll";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF8F5",
};

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "QR Menu & Table Ordering Software for Restaurants | Tablory",
    template: "%s | Tablory",
  },
  description:
    "QR menus and table ordering for Indian restaurants. Manage live bills, kitchen tickets, multilingual menus and direct UPI payments. Start a 14-day free trial.",
  alternates: {
    canonical: "/",
  },
  applicationName: "Tablory",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tablory",
  },
  formatDetection: {
    telephone: false,
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/assets/favicon.png?v=2",
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "QR Menu & Table Ordering Software for Restaurants | Tablory",
    description:
      "QR menus and table ordering for Indian restaurants. Manage live bills, kitchen tickets, multilingual menus and direct UPI payments. Start a 14-day free trial.",
    url: APP_URL,
    siteName: "Tablory",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/assets/og-image.png",
        width: 1734,
        height: 907,
        alt: "Tablory — QR Digital Menus & Table Ordering for Restaurants",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "QR Menu & Table Ordering Software for Restaurants | Tablory",
    description:
      "QR menus and table ordering for Indian restaurants. Manage live bills, kitchen tickets, multilingual menus and direct UPI payments. Start a 14-day free trial.",
    images: ["/assets/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${lora.variable}`}
    >
      <body className="min-h-screen bg-[#FAF8F5] text-[#18181B] antialiased">
        <MarketingAnalyticsProvider>
          <PwaRuntimeBridge />
          <SmoothScroll />
          {children}
          <Toaster position="top-right" richColors closeButton />
        </MarketingAnalyticsProvider>
      </body>
    </html>
  );
}
