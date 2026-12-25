"use client";

import { forks, type ForkId } from "@/lib/places";
import { SignArrow } from "./Navigation";
import { useTrip } from "./Trip";

/** The big sign where the road splits: two boards, one for each way. */
export default function Fork({ id }: { id: ForkId }) {
  const { road, take } = useTrip();
  const fork = forks[id];
  const taken = id === "fork" ? road.first : road.last;

  return (
    <div className="sign fork-sign" role="group" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="text-2xl leading-tight font-black md:text-4xl">
        {fork.title}
      </h3>
      <p className="mt-1 md:text-lg">{fork.text}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 md:mt-5 md:gap-4">
        {fork.ways.map((way, right) => (
          <button
            key={way.name}
            type="button"
            aria-pressed={taken === way.takes}
            onClick={() => take(id, way.takes)}
            className="fork-way"
          >
            <SignArrow
              className={`size-7 md:size-10 ${right ? "rotate-45" : "-rotate-45"}`}
            />
            <span className="block text-lg leading-tight font-black min-[360px]:text-xl md:text-3xl">
              {way.name}
            </span>
            <span className="block text-sm leading-snug font-semibold md:text-base">
              {way.stops}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
