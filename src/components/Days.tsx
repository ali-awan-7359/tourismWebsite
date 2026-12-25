"use client";

import Image from "next/image";
import { useTrip } from "./Trip";

const days = [
  {
    title: "Walk",
    text: "Trek through remote valleys, along glaciers and up to meadows that no road reaches.",
  },
  {
    title: "Drive",
    text: "Cross high passes and follow the Karakoram Highway, stopping whenever the view asks for it.",
  },
  {
    title: "Stay a while",
    text: "Spend time in the villages. The people are as good a reason to come as the peaks.",
  },
];

const title = "Photographs only get you so far";

function List() {
  return (
    <div className="grid gap-5 md:grid-cols-3 md:gap-10">
      {days.map((day) => (
        <div key={day.title}>
          <h3 className="text-2xl font-extrabold md:text-3xl">{day.title}</h3>
          <p className="mt-1 max-w-sm text-lg md:mt-2">{day.text}</p>
        </div>
      ))}
    </div>
  );
}

/** Back to the first fork, to drive the road not taken. */
function OtherRoad() {
  const { road, take } = useTrip();
  const north = road.first === "north";
  return (
    <button
      type="button"
      onClick={() => {
        take("fork", north ? "south" : "north");
        document.getElementById("fork")?.scrollIntoView();
      }}
      className="plate mt-6 bg-paint text-tar hover:bg-white"
    >
      {north ? "Now drive the Skardu road" : "Now drive to Khunjerab Pass"}
    </button>
  );
}

/** What a trip involves: over the end of the 3D drive, or beneath the flat map. */
export default function Days({ live = false }: { live?: boolean }) {
  if (live) {
    return (
      <section id="days" className="drive-finale">
        {/* The headline sticks only within this box, so the sign pushes it away. */}
        <div className="flex-1 pb-8">
          <h2 className="heading">{title}</h2>
        </div>
        <div className="sign mx-auto w-full max-w-6xl p-7 md:p-10">
          <List />
          <OtherRoad />
        </div>
      </section>
    );
  }
  return (
    <section id="days" className="film">
      <div className="gutter relative z-10 mx-auto max-w-7xl pt-20 md:pt-28">
        <h2 className="heading mb-10 max-w-4xl md:mb-14">{title}</h2>
        <List />
      </div>
      <div className="film-frame md:-mt-[6vw]">
        <Image
          src="/images/passu-cones.jpg"
          alt="The Karakoram Highway running towards the Passu Cones"
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>
    </section>
  );
}
