import type { Metadata, Viewport } from "next";
import { Manrope, Sora } from "next/font/google";
import { SEO_COPY, getSiteUrl } from "@/lib/seo";
import "@/styles/globals.css";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: SEO_COPY.title,
    template: SEO_COPY.titleTemplate,
  },
  description: SEO_COPY.description,
  applicationName: SEO_COPY.productName,
  keywords: [...SEO_COPY.keywords],
  authors: [{ name: SEO_COPY.brandName }],
  creator: SEO_COPY.brandName,
  publisher: SEO_COPY.brandName,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SEO_COPY.productName,
    title: SEO_COPY.ogTitle,
    description: SEO_COPY.ogDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_COPY.ogTitle,
    description: SEO_COPY.ogDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#0b211b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sora.variable} ${manrope.variable}`}>
      <body>{children}</body>
    </html>
  );
}
