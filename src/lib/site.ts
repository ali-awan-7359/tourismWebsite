export const siteUrl = "https://tourism-website-five-chi.vercel.app";

export const whatsappNumber = "923442084737";

export const whatsappLink = (message: string) =>
  `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

export const socials = [
  {
    name: "Instagram",
    handle: "@karakoram_trails_by_luqman",
    href: "https://www.instagram.com/karakoram_trails_by_luqman",
  },
  {
    name: "Facebook",
    handle: "KarakoramTrailsByLuqman",
    href: "https://www.facebook.com/KarakoramTrailsByLuqman",
  },
  {
    name: "YouTube",
    handle: "@karakoramtrailsbyluqman",
    href: "https://youtube.com/@karakoramtrailsbyluqman",
  },
];

/** The hero picture fills the screen's height; dense phone screens need fewer pixels. */
export const heroSizes = "(max-width: 767px) 70vh, max(100vw, 100vh)";
