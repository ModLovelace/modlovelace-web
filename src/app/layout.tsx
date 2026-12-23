import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Anton, Playfair_Display } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { siteConfig } from "@/config/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const antonPoster = Anton({
  variable: "--font-poster",
  subsets: ["latin"],
  weight: "400",
});

const playfairEditorial = Playfair_Display({
  variable: "--font-serif-editorial",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0d110f" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(`https://${siteConfig.domain}`),
  title: {
    default: "Enrique Becerra | Ingeniero de Soluciones · Mobile, Web & Desktop",
    template: "%s | Enrique Becerra",
  },
  description:
    "Portafolio editorial de Enrique Becerra (ModLovelace). Ingeniero de soluciones diseñando software de extremo a extremo en Mobile, Web, Desktop y tooling open source.",
  keywords: [
    "Enrique Becerra",
    "ModLovelace",
    "Ingeniero de Soluciones",
    "Solutions Engineer",
    "Arquitectura de Software",
    "Mobile",
    "Web",
    "Desktop",
    "Flutter",
    "Swift 6",
    ".NET Core",
    "Open Source",
  ],
  authors: [{ name: "Enrique Becerra", url: `https://${siteConfig.domain}` }],
  creator: "Enrique Becerra (ModLovelace)",
  publisher: "Enrique Becerra",
  alternates: {
    canonical: `https://${siteConfig.domain}`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "Enrique Becerra | Ingeniero de Soluciones · Mobile, Web & Desktop",
    description:
      "Arquitectura resiliente, claridad técnica e impacto medible en Mobile, Web, Desktop y herramientas open source.",
    url: `https://${siteConfig.domain}`,
    siteName: "Enrique Becerra (ModLovelace)",
    locale: "es_PE",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Enrique Becerra | Ingeniero de Soluciones",
    description:
      "Soluciones de software de extremo a extremo en Mobile, Web, Desktop y tooling open source.",
    creator: "@modlovelace",
  },
  icons: {
    icon: "/favicon.ico",
  },
  verification: {
    google: "SquMRkov6k2-OVLRw2kYtdcpCZMacVnstCJCJ4ioU2o",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `https://${siteConfig.domain}/#person`,
      name: "Enrique Becerra",
      alternateName: ["ModLovelace", "Mod", "Enrique Rafael Becerra Bocangel"],
      url: `https://${siteConfig.domain}`,
      jobTitle: "Ingeniero de Soluciones · Mobile, Web & Desktop",
      description: siteConfig.description,
      email: siteConfig.email,
      sameAs: [
        siteConfig.links.github,
        siteConfig.links.linkedin,
        siteConfig.links.youtube,
        siteConfig.links.instagram,
        siteConfig.links.lab,
      ],
      knowsAbout: [
        "Arquitectura de Soluciones",
        "Flutter",
        "Dart",
        "Swift 6",
        "Kotlin",
        "React",
        "Next.js",
        ".NET Core",
        "Docker",
        "Linux",
        "Electron",
        "AI Agent Workflows",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `https://${siteConfig.domain}/#website`,
      url: `https://${siteConfig.domain}`,
      name: "Enrique Becerra | Ingeniero de Soluciones",
      description: siteConfig.description,
      publisher: {
        "@id": `https://${siteConfig.domain}/#person`,
      },
      inLanguage: "es-PE",
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${antonPoster.variable} ${playfairEditorial.variable} h-full`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200 antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
