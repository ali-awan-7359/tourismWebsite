import type { Metadata } from "next";
import { Noto_Nastaliq_Urdu, Overpass } from "next/font/google";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// Overpass descends from the lettering on highway signs.
const overpass = Overpass({
  variable: "--font-overpass",
  subsets: ["latin"],
});

// Place names on the milestones and signs. Small and mostly below the fold, so not preloaded.
const nastaliq = Noto_Nastaliq_Urdu({
  variable: "--font-nastaliq",
  subsets: ["arabic"],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "Karakoram Trails by Luqman | Explore Northern Pakistan",
    template: "%s | Karakoram Trails by Luqman",
  },

  description:
    "Discover the mountains of northern Pakistan with Karakoram Trails by Luqman. Explore Hunza, Passu, Fairy Meadows, Gilgit-Baltistan and unforgettable mountain journeys.",

  applicationName: "Karakoram Trails by Luqman",

  authors: [
    {
      name: "Luqman",
    },
  ],

  creator: "Luqman",

  publisher: "Karakoram Trails by Luqman",

  keywords: [
    "Karakoram Trails",
    "Karakoram Trails by Luqman",
    "Karakoram Trails Pakistan",
    "Karakoram Trails Luqman",
    "KT by Luqman",
    "KT Luqman",
    "Luqman tourism",
    "Luqman travel Pakistan",
    "Pakistan tourism",
    "Pakistan travel",
    "Northern Pakistan tourism",
    "Northern Pakistan tours",
    "Northern Pakistan travel",
    "Karakoram tourism",
    "Karakoram tours",
    "Karakoram mountains",
    "Hunza Valley",
    "Hunza Valley tours",
    "Passu",
    "Passu Cones",
    "Passu tours",
    "Gilgit Baltistan",
    "Gilgit Baltistan tourism",
    "Gilgit Baltistan tours",
    "Skardu tours",
    "Fairy Meadows",
    "Fairy Meadows tours",
    "Naltar Valley",
    "Khunjerab Pass",
    "Pakistan mountain tours",
    "Pakistan adventure tours",
    "Pakistan trekking tours",
    "Pakistan hiking tours",
  ],

  alternates: {
    canonical: siteUrl,
  },

  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Karakoram Trails by Luqman",
    title: "Karakoram Trails by Luqman | Explore Northern Pakistan",
    description:
      "Explore the mountains, valleys and cultures of northern Pakistan with Karakoram Trails by Luqman.",
    images: [
      {
        url: "/images/share.jpg",
        width: 1200,
        height: 630,
        alt: "Nanga Parbat above a pine forest, under the word Karakoram",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Karakoram Trails by Luqman | Explore Northern Pakistan",
    description:
      "Explore the mountains, valleys and cultures of northern Pakistan with Karakoram Trails by Luqman.",
    images: ["/images/share.jpg"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-video-preview": -1,
      "max-snippet": -1,
    },
  },

  category: "travel",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${overpass.variable} ${nastaliq.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
