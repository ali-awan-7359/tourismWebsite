"use client";

import { useState } from "react";
import { destinations, months, type Season } from "@/lib/places";
import { allNearby } from "@/lib/nearby";
import { whatsappLink } from "@/lib/site";
import { useTrip } from "./Trip";

const lengths = ["3 to 5 days", "About a week", "10 days or more"];

const ideas = [
  { name: "Blossom in Hunza", places: ["hunza", "passu"], month: 3, length: 1 },
  { name: "Camp under Nanga Parbat", places: ["fairy-meadows"], month: 6, length: 0 },
  { name: "Snow on the Skardu dunes", places: ["skardu"], month: 0, length: 0 },
  {
    name: "All the way to China",
    places: ["fairy-meadows", "hunza", "passu", "khunjerab"],
    month: 8,
    length: 2,
  },
  {
    name: "Deosai and the cold desert",
    places: ["skardu", "deosai", "sarfaranga", "shigar"],
    month: 7,
    length: 1,
  },
  {
    name: "The Skardu road to Khaplu",
    places: ["basho", "kachura", "skardu", "shigar", "khaplu"],
    month: 8,
    length: 2,
  },
];

const seasonNotes: Record<Season, string> = {
  2: "Good time to go",
  1: "Possible, but cold",
  0: "Usually shut by snow",
};

const option =
  "min-h-11 rounded-md border-2 px-3 pt-1 font-bold transition-colors";
const optionOn = "border-paint bg-paint text-tar";
const optionOff = "border-white/50 hover:border-white";

export default function Planner() {
  const { chosen, toggle, choose } = useTrip();
  const [month, setMonth] = useState<number | null>(null);
  const [length, setLength] = useState<string | null>(null);
  const [people, setPeople] = useState(2);

  const extras = allNearby.filter((place) => chosen.includes(place.id));
  const names = [...destinations, ...allNearby]
    .filter((place) => chosen.includes(place.id))
    .map((place) => place.name);

  const message = [
    "Hello Luqman, I'd like to plan a trip with Karakoram Trails.",
    "",
    `Places: ${names.length ? names.join(", ") : "not sure yet, please suggest some"}`,
    `When: ${month === null ? "flexible" : months[month]}`,
    `How long: ${length ?? "not decided"}`,
    `People: ${people}`,
    "",
    "What would you recommend, and what would it cost?",
  ].join("\n");

  return (
    <section id="plan" className="bg-asphalt px-3 py-3 md:px-6 md:py-6">
      <div className="sign px-6 py-14 md:px-14 md:py-20">
        <div className="mx-auto max-w-7xl">
          <h2 className="heading">Plan a trip</h2>
          <p className="mt-4 max-w-xl text-lg">
            Pick what you know and leave the rest. It becomes a WhatsApp
            message to Luqman that you can edit before you send it.
          </p>
          <p className="mt-3 max-w-xl text-lg">
            Not sure where to go?{" "}
            <a
              href="#drive"
              className="font-bold text-paint underline decoration-2 underline-offset-4 hover:text-white"
            >
              Drive the road first
            </a>
            , and add places as you pass them.
          </p>

          <h3 className="mt-10 text-2xl font-black">Start from an idea</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {ideas.map((idea) => (
              <button
                key={idea.name}
                type="button"
                onClick={() => {
                  choose(idea.places);
                  setMonth(idea.month);
                  setLength(lengths[idea.length]);
                }}
                className={`${option} ${optionOff} text-left`}
              >
                {idea.name}
              </button>
            ))}
          </div>

          <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
            <div className="space-y-10">
              <fieldset>
                <legend className="text-2xl font-black">Where</legend>
                <div className="mt-3 border-t-2 border-white/40">
                  {destinations.map((place) => (
                    <label
                      key={place.id}
                      className="flex min-h-14 cursor-pointer items-center gap-4 border-b-2 border-white/40 py-2 has-focus-visible:outline-3 has-focus-visible:outline-paint"
                    >
                      <input
                        type="checkbox"
                        checked={chosen.includes(place.id)}
                        onChange={() => toggle(place.id)}
                        className="size-6 shrink-0 accent-paint outline-none"
                      />
                      <span className="pt-1 text-xl font-bold">
                        {place.name}
                      </span>
                      <span className="ml-auto pt-1 text-right text-base">
                        {month === null
                          ? place.region
                          : seasonNotes[place.seasons[month]]}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="mt-4 text-lg">
                  {extras.length > 0 && <>Also in your trip: {extras.map((place) => place.name).join(", ")}. </>}
                  <a href="#around" className="font-bold text-paint underline decoration-2 underline-offset-4 hover:text-white">
                    {extras.length ? "Change these" : "See more places around Skardu"}
                  </a>
                </p>
              </fieldset>

              <fieldset>
                <legend className="text-2xl font-black">When</legend>
                <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {months.map((name, index) => (
                    <button
                      key={name}
                      type="button"
                      aria-label={name}
                      aria-pressed={month === index}
                      onClick={() => setMonth(month === index ? null : index)}
                      className={`${option} ${month === index ? optionOn : optionOff}`}
                    >
                      {name.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-2xl font-black">How long</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {lengths.map((name) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={length === name}
                      onClick={() => setLength(length === name ? null : name)}
                      className={`${option} ${length === name ? optionOn : optionOff}`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-2xl font-black">How many of you</legend>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="One fewer person"
                    disabled={people === 1}
                    onClick={() => setPeople(people - 1)}
                    className={`${option} ${optionOff} min-w-11 text-2xl disabled:opacity-40`}
                  >
                    −
                  </button>
                  <output
                    aria-live="polite"
                    className="w-12 pt-1 text-center text-3xl font-black"
                  >
                    {people}
                  </output>
                  <button
                    type="button"
                    aria-label="One more person"
                    disabled={people === 30}
                    onClick={() => setPeople(people + 1)}
                    className={`${option} ${optionOff} min-w-11 text-2xl disabled:opacity-40`}
                  >
                    +
                  </button>
                </div>
              </fieldset>
            </div>

            <div className="lg:sticky lg:top-24 lg:self-start">
              <h3 className="text-2xl font-black">Your message</h3>
              <p className="mt-3 rounded-2xl rounded-tr-none bg-[#d9fdd3] p-5 text-lg break-words whitespace-pre-line text-tar">
                {message}
              </p>
              <a
                href={whatsappLink(message)}
                target="_blank"
                rel="noopener noreferrer"
                className="plate mt-5 !min-h-14 w-full bg-paint text-lg text-tar hover:bg-white"
              >
                Open in WhatsApp
              </a>
              <p className="mt-3">Nothing is sent until you press send there.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
