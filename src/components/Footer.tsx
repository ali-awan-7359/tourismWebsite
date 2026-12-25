import { socials } from "@/lib/site";

const icons: Record<string, React.ReactNode> = {
  Instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="2.2">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.3" />
      <circle cx="17.4" cy="6.6" r="1.3" fill="currentColor" stroke="none" />
    </g>
  ),
  Facebook: (
    <path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.6-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12Z" />
  ),
  YouTube: (
    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.9V8.1l6.5 3.9-6.5 3.9Z" />
  ),
};

export default function Footer() {
  return (
    <footer className="gutter bg-asphalt pt-16 pb-10 text-white md:pt-24">
      <div className="mx-auto max-w-7xl">
        <h2 className="heading">See more of the road</h2>
        <p className="mt-4 max-w-lg text-lg">
          Follow along for photos and films from the north.
        </p>

        <ul className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {socials.map((social) => (
            <li key={social.name}>
              <a
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="number-plate"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  className="size-11 shrink-0"
                >
                  {icons[social.name]}
                </svg>
                <span className="min-w-0 pt-2">
                  <span className="block text-3xl leading-none font-black tracking-tight">
                    {social.name}
                  </span>
                  <span className="mt-1.5 block text-sm font-semibold wrap-anywhere">
                    {social.handle}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-20 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t-4 border-dashed border-white/70 pt-6">
          <p>© {new Date().getFullYear()} Karakoram Trails by Luqman</p>
          <p>Skardu, Gilgit-Baltistan, Pakistan</p>
          <p>
            Mountain shapes from{" "}
            <a
              href="https://registry.opendata.aws/terrain-tiles/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              Terrain Tiles
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
