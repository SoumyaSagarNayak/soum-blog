import type { Metadata } from "next";
import "./globals.css";

function resolveSiteUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(normalized);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(),
  title: {
    default: "Soum Blogs — Technical Write-Ups",
    template: "%s — Soum Blogs",
  },
  description:
    "Classic, minimal technical write-ups and engineering notes published directly from the browser, organized year-wise.",
  openGraph: {
    type: "website",
    siteName: "Soum Blogs",
    title: "Soum Blogs — Technical Write-Ups",
    description:
      "Classic, minimal technical write-ups and engineering notes published directly from the browser, organized year-wise.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Soum Blogs — Technical Write-Ups",
    description:
      "Classic, minimal technical write-ups and engineering notes published directly from the browser, organized year-wise.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
        {children}
      </body>
    </html>
  );
}
