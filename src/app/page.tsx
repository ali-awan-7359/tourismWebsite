import Around from "@/components/Around";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Journey from "@/components/Journey";
import LuqmanStory from "@/components/LuqmanStory";
import Navigation from "@/components/Navigation";
import Planner from "@/components/Planner";
import { TripProvider } from "@/components/Trip";
import { siteUrl, socials, whatsappNumber } from "@/lib/site";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  "@id": `${siteUrl}/#organization`,
  name: "Karakoram Trails by Luqman",
  alternateName: [
    "Karakoram Trails",
    "Karakoram Trails Luqman",
    "KT by Luqman",
  ],
  url: siteUrl,
  description:
    "Karakoram Trails by Luqman offers mountain journeys and tourism experiences across northern Pakistan, including Hunza, Passu, Gilgit-Baltistan and surrounding destinations.",
  image: `${siteUrl}/images/passu-cones.jpg`,
  sameAs: socials.map((social) => social.href),
  telephone: `+${whatsappNumber}`,
  areaServed: {
    "@type": "Country",
    name: "Pakistan",
  },
  knowsAbout: [
    "Karakoram Mountains",
    "Northern Pakistan",
    "Hunza Valley",
    "Passu",
    "Passu Cones",
    "Gilgit-Baltistan",
    "Skardu",
    "Fairy Meadows",
    "Deosai National Park",
    "Shigar Valley",
    "Sarfaranga Cold Desert",
    "Khaplu",
    "Naltar Valley",
    "Khunjerab Pass",
    "Pakistan tourism",
    "Mountain tourism",
    "Adventure travel",
    "Trekking in Pakistan",
  ],
  serviceType: [
    "Mountain Tours",
    "Adventure Tours",
    "Northern Pakistan Tours",
    "Mountain Tourism",
    "Trekking Experiences",
    "Travel Experiences",
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />

      <TripProvider>
        <Navigation />
        <main>
          {/* The hero is sticky, so links to the top need something that isn't. */}
          <div id="home" />
          <Hero />
          <Journey />
          <Around />
          <LuqmanStory />
          <Planner />
        </main>
        <Footer />
      </TripProvider>
    </>
  );
}
