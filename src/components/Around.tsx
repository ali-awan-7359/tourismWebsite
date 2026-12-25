"use client";

import { nearby } from "@/lib/nearby";
import { useTrip } from "./Trip";

/** Smaller places to add to a trip, on boards like those at a road junction. */
export default function Around() {
  const { chosen, toggle } = useTrip();

  return (
    <section id="around" aria-labelledby="around-title" className="bg-snow text-tar">
      <div className="gutter mx-auto max-w-7xl py-16 md:py-28">
        <h2 id="around-title" className="heading">
          Around Skardu
        </h2>
        <p className="mt-4 max-w-xl text-lg md:text-xl">
          Most of these take half a day or a day from the town. Add the ones you
          like, and Luqman will fit them in.
        </p>
        <div className="mt-10 grid items-start gap-5 md:mt-14 md:grid-cols-2 md:gap-8">
          {nearby.map((group) => (
            <div key={group.from} className="sign p-6 md:p-9">
              <h3 className="text-2xl font-black md:text-3xl">{group.from}</h3>
              <ul className="mt-3">
                {group.places.map((place) => {
                  const added = chosen.includes(place.id);
                  return (
                    <li
                      key={place.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-t-2 border-white/40 py-4"
                    >
                      <div>
                        <h4 className="text-xl leading-tight font-extrabold">{place.name}</h4>
                        <p className="mt-1 leading-snug">{place.text}</p>
                      </div>
                      <button
                        type="button"
                        aria-pressed={added}
                        aria-label={`Add ${place.name} to my trip`}
                        onClick={() => toggle(place.id)}
                        className={`min-h-11 min-w-20 rounded-md px-3 pt-1 font-bold transition-colors ${
                          added ? "bg-white text-sign" : "bg-paint text-tar hover:bg-white"
                        }`}
                      >
                        {added ? "Added" : "Add"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
