import type { Metadata } from "next";
import { CookiePreferences } from "@/components/layout/CookiePreferences";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Newbie Parent",
  icons: { icon: "/newbie/logo.webp" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB">
      <head>
        {/* The importer publishes the reference stylesheet with its local media URLs. */}
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/reference/site.css" />
      </head>
      <body className="bg-brand-off-black">
        <CookiePreferences />
        {children}
      </body>
    </html>
  );
}
