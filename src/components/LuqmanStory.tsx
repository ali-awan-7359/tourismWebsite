import Image from "next/image";
import { whatsappLink } from "@/lib/site";
import SkarduTime from "./SkarduTime";

export default function LuqmanStory() {
  return (
    <section id="luqman" className="bg-paint">
      <div className="kerb" />

      <div className="gutter mx-auto grid max-w-7xl gap-12 py-16 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center md:gap-16 md:py-28">
        <figure>
          <Image
            src="/images/luqman.jpeg"
            alt="Luqman leaning on a black Toyota Prado, with a bare mountain behind"
            width={963}
            height={1280}
            sizes="(max-width: 767px) 92vw, 42vw"
            className="h-auto w-full"
          />
          <figcaption className="mt-3 font-semibold">
            Luqman, August 2026
          </figcaption>
        </figure>

        <div>
          <h2 className="heading">The north is home</h2>

          <div className="mt-8 max-w-xl space-y-5 text-lg md:text-xl">
            <p>
              I live in Skardu, surrounded by the mountains, valleys, roads and
              communities that make the north unforgettable.
            </p>
            <p>
              I know the places beyond the photographs: the people, the quieter
              roads, the way the land changes from one valley to the next.
            </p>
            <p>
              Karakoram Trails came out of that. I want to share northern
              Pakistan with people who would like to see it for themselves.
            </p>
          </div>

          <a
            href={whatsappLink(
              "Hello Luqman, I found you through the Karakoram Trails website and have a question.",
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="plate mt-9 bg-tar text-white hover:bg-sky"
          >
            Ask Luqman a question
          </a>
          <SkarduTime />
        </div>
      </div>
    </section>
  );
}
