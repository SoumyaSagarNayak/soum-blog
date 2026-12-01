import type { Metadata } from "next";
import { Inter, DM_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-inter",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-dm-mono",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Soum Blogs — Technical Write-Ups",
    template: "%s — Soum Blogs",
  },
  description:
    "Classic, minimal technical write-ups and engineering notes published as PDFs, organized year-wise.",
  openGraph: {
    type: "website",
    siteName: "Soum Blogs",
    title: "Soum Blogs — Technical Write-Ups",
    description:
      "Classic, minimal technical write-ups and engineering notes published as PDFs, organized year-wise.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Soum Blogs — Technical Write-Ups",
    description:
      "Classic, minimal technical write-ups and engineering notes published as PDFs, organized year-wise.",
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
      className={`${inter.variable} ${dmMono.variable} ${instrumentSerif.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
        {children}
      </body>
    </html>
  );
}
