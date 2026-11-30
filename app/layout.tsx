import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { IBM_Plex_Sans, Newsreader } from "next/font/google";
import { ToastProvider } from "@/app/ui";
import { SiteStructuredData } from "@/app/structured-data";
import { PrivacyConsentProvider } from "@/app/privacy-consent";
import { LocaleProvider } from "@/app/i18n";
import { themeInitScript, themeStyles, themeTokens } from "@/app/theme";
import { siteConfig } from "@/site.config";
import "./globals.css";

const sans = IBM_Plex_Sans({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });
const display = Newsreader({ variable: "--font-display", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: "Catch campaign conflicts before approval", template: "%s | BrandLens" },
  description: siteConfig.description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: siteConfig.name, title: "Catch campaign conflicts before approval", description: siteConfig.description, locale: "en_US", url: "/", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title: "Catch campaign conflicts before approval", description: siteConfig.description, images: ["/opengraph-image"] },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon.ico" }], apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { colorScheme: "light dark", themeColor: themeTokens.light.bg };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const nonce = (await headers()).get("x-nonce") ?? "";
  return <html lang="en" data-theme="light" suppressHydrationWarning className={`${sans.variable} ${display.variable}`}><head><style nonce={nonce}>{themeStyles}</style><script id="brandlens-theme-init" nonce={nonce} dangerouslySetInnerHTML={{ __html: themeInitScript }}/></head><body><SiteStructuredData/><LocaleProvider><PrivacyConsentProvider><ToastProvider>{children}</ToastProvider></PrivacyConsentProvider></LocaleProvider></body></html>;
}
