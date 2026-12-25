import { socials } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="gutter bg-asphalt pt-16 pb-10 text-white md:pt-24">
      <div className="mx-auto max-w-7xl">
        <p className="max-w-lg text-lg">
          Photos and films from the north, on whichever one you use.
        </p>
        <ul className="mt-6 flex flex-col gap-x-14 gap-y-3 md:flex-row md:flex-wrap">
          {socials.map((social) => (
            <li key={social.name}>
              <a
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-5xl font-black tracking-tight decoration-paint decoration-6 underline-offset-8 hover:underline md:text-6xl"
              >
                {social.name}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-20 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t-4 border-dashed border-white/70 pt-6">
          <p>© {new Date().getFullYear()} Karakoram Trails by Luqman</p>
          <p>Skardu, Gilgit-Baltistan, Pakistan</p>
        </div>
      </div>
    </footer>
  );
}
