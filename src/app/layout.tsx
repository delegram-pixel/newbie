import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { EnquiryForms } from "@/components/forms/EnquiryForms";
import { HashScroll } from "@/components/HashScroll";
import { InviteShare } from "@/components/InviteShare";
import { NavMenuEnhance } from "@/components/NavMenuEnhance";
import { CookiePreferences, filterAnalyticsEvent } from "@/components/layout/CookiePreferences";
import "./globals.css";
import "./editorial.css";
import "./team-governance.css";
import "./record-attempt.css";
import "./home-promo.css";

export const metadata: Metadata = {
  title: "The Newbie Parent",
  icons: { icon: "/newbie/logo-small.webp" },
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
        <CookiePreferences>
          <Analytics beforeSend={filterAnalyticsEvent} />
        </CookiePreferences>
        <EnquiryForms />
        <HashScroll />
        <InviteShare />
        <NavMenuEnhance />
        {children}
      </body>
    </html>
  );
}
