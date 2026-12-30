import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import Script from "next/script";
import { Suspense } from "react";
import "./globals.css";
import ScrollToTop from "./components/ScrollToTop";
import JsonLd from "./components/JsonLd";
import { buildMedicalBusinessSchema } from "./lib/jsonLd";
import { getDisplayedGoogleReviews } from "@/lib/google-reviews";
import { CMSRoute } from "@/lib/cms/route";
import { publicSiteOrigin } from "@/lib/cms/site-origin";

const SITE_ORIGIN = publicSiteOrigin();

const sans = Inter({
  variable: "--font-sans-ui",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const serif = Playfair_Display({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: "Integrative Medicine Clinic in Reno, NV | Reno Regenerative Medicine",
    template: "%s | Reno Regenerative Medicine",
  },
  description:
    "Looking for an integrative medicine center? Reno Regenerative Medicine helps with knee, back, and joint pain, helping your body heal naturally. Call today!",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  verification: {
    google: "UhwRSp8OCcneNgyrb44d76TSDrDNYhYCnwREeVkHmiU",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/images/fevicon.jpg", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/images/fevicon.jpg",
  },
  openGraph: {
    siteName: "Reno Regenerative Medicine",
    locale: "en_US",
    type: "website",
    url: `${SITE_ORIGIN}/`,
  },
  twitter: {
    card: "summary_large_image",
  },
};

async function SiteReviewsJsonLd() {
  const reviewsPayload = await getDisplayedGoogleReviews();
  return <JsonLd schema={buildMedicalBusinessSchema(reviewsPayload)} />;
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-PFQEPHKT3B"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-PFQEPHKT3B');
          `}
        </Script>
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "yj6muwc7nz");
          `}
        </Script>
      </head>
      <body
        className="min-h-full flex flex-col bg-white text-ink"
        suppressHydrationWarning
      >
        <Suspense fallback={null}>
          <SiteReviewsJsonLd />
        </Suspense>
        <Suspense fallback={null}>
          <ScrollToTop />
        </Suspense>
        <CMSRoute>{children}</CMSRoute>
      </body>
    </html>
  );
}
