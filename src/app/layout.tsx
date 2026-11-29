import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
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
    default: "Tablory — Every Table Has a Story. Serve It Faster.",
    template: "%s | Tablory",
  },
  description:
    "Create, customize, and publish mobile-first QR digital menus with table-level ordering, instant UPI payments, and real-time kitchen alerts.",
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
    title: "Tablory — Every Table Has a Story. Serve It Faster.",
    description:
      "Mobile-first QR digital menus, table-level ordering, instant UPI payments, and live kitchen alerts.",
    url: APP_URL,
    siteName: "Tablory",
    type: "website",
    images: [
      {
        url: "/assets/og-image.png",
        width: 1200,
        height: 630,
        alt: "Tablory — QR Digital Menus & Table Ordering",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tablory — Every Table Has a Story. Serve It Faster.",
    description:
      "Mobile-first QR digital menus, table-level ordering, instant UPI payments, and live kitchen alerts.",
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
        <SmoothScroll />
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
