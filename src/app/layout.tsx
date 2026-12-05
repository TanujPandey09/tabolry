import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { MarketingAnalyticsProvider } from "@/components/analytics/marketing-analytics-provider";
import { SmoothScroll } from "@/components/ui/smooth-scroll";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-playfair",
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
  icons: {
    icon: "/assets/favicon.png?v=2",
    shortcut: "/assets/favicon.png?v=2",
    apple: "/assets/favicon.png?v=2",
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
      className={`${plusJakartaSans.variable} ${playfairDisplay.variable}`}
    >
      <body className="min-h-screen bg-[#FAF8F5] text-[#18181B] antialiased">
        <MarketingAnalyticsProvider>
          <SmoothScroll />
          {children}
          <Toaster position="top-right" richColors closeButton />
        </MarketingAnalyticsProvider>
      </body>
    </html>
  );
}
