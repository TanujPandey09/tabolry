import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { SmoothScroll } from "@/components/ui/smooth-scroll";
import "./globals.css";

const GTM_ID = "GTM-P7RLCQPZ";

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
    default: "Tablory — QR Menu & Table Ordering Software for Restaurants",
    template: "%s | Tablory",
  },
  description:
    "Create digital QR menus, receive table orders, manage your kitchen, and accept direct UPI payments with Tablory. Start your 14-day free trial.",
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
    title: "Tablory — QR Menu & Table Ordering Software for Restaurants",
    description:
      "Create digital QR menus, receive table orders, manage your kitchen, and accept direct UPI payments with Tablory. Start your 14-day free trial.",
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
    title: "Tablory — QR Menu & Table Ordering Software for Restaurants",
    description:
      "Create digital QR menus, receive table orders, manage your kitchen, and accept direct UPI payments with Tablory. Start your 14-day free trial.",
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
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <Script id="gtm-init" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
        <Script
          id="gtm"
          src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
          strategy="beforeInteractive"
        />
        <SmoothScroll />
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
