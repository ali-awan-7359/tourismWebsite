"use client";

import Image from "next/image";
import { Fragment } from "react";
import { legsOf, places, type Place } from "@/lib/places";
import Fork from "./Fork";
import Road from "./Road";
import { useTrip } from "./Trip";

// Spread by fixed steps rather than at random, so server and browser agree.
const flakes = Array.from({ length: 44 }, (_, index) => ({
  left: `${((index * 61.8) % 100).toFixed(1)}%`,
  width: 3 + (index % 4) * 1.5,
  height: 3 + (index % 4) * 1.5,
  animationDuration: `${9 + (index % 7) * 1.7}s`,
  animationDelay: `${-((index * 3.7) % 19).toFixed(1)}s`,
}));

function Milestone({ place }: { place: Place }) {
  return (
    <div className="milestone">
      <div className="milestone-cap">
        <span lang="ur" dir="rtl" className="urdu block text-sm font-bold">
          {place.urdu}
        </span>
      </div>
      <p className="pt-2.5 pb-1.5 leading-none">
        <span className="block text-2xl font-black tracking-tight">
          {place.metres}
        </span>
        <span className="text-sm font-semibold">metres</span>
      </p>
    </div>
  );
}

function Stop({ place, flip, night }: { place: Place; flip: boolean; night: boolean }) {
  const { chosen, toggle } = useTrip();
  const added = chosen.includes(place.id);
  const { photo } = place;

  return (
    <article
      id={place.id}
      className={`${night ? "text-white" : ""} grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-5 md:gap-x-10 ${
        flip
          ? "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          : "md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
      }`}
    >
      <div data-lane className={flip ? "" : "md:order-2"} />

      <div className={flip ? "" : "md:justify-self-end"}>
        {photo && (
          <div
            data-keep
            className="relative border-8 border-white shadow-[0_10px_24px_rgb(29_30_32/0.28)] md:border-12"
            style={{ maxWidth: Math.min(photo.width + 24, 700) }}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              sizes="(max-width: 767px) 85vw, 680px"
              className="h-auto w-full"
            />
            <div
              className={`absolute -bottom-6 right-4 ${flip ? "md:-left-12 md:right-auto" : "md:-right-12"}`}
            >
              <Milestone place={place} />
            </div>
          </div>
        )}
        {!photo && (
          <div data-keep className="w-fit">
            <Milestone place={place} />
          </div>
        )}

        <div data-keep className="mt-10 max-w-xl">
          <h3 className="heading">{place.name}</h3>
          <p className={`mt-1 text-lg font-bold ${night ? "text-paint" : "text-sky"}`}>{place.region}</p>
          <p className="mt-4 text-lg">{place.description}</p>

          <dl className="mt-5 space-y-3">
            <div>
              <dt className="font-extrabold">When to come</dt>
              <dd>{place.when}</dd>
            </div>
            <div>
              <dt className="font-extrabold">While you&apos;re there</dt>
              <dd>{place.see}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {!place.landmark && <button
              type="button"
              aria-pressed={added}
              aria-label={`Add ${place.name} to my trip`}
              onClick={() => toggle(place.id)}
              className={`plate ${
                added
                  ? "bg-sign text-white hover:bg-tar"
                  : night
                    ? "bg-paint text-tar hover:bg-white"
                    : "bg-tar text-white hover:bg-sky"
              }`}
            >
              {added ? "Added to my trip" : "Add to my trip"}
            </button>}
            {added && (
              <a
                href="#plan"
                className="font-bold underline decoration-2 underline-offset-4"
              >
                Plan the rest
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/** Without the 3D nothing waits at a fork: a road is shown until another is picked. */
export default function Places() {
  const { road } = useTrip();
  const legs = legsOf({ first: road.first ?? "north", last: road.last ?? "khaplu" });
  const stops = places.filter((place) => legs.includes(place.leg));
  return (
    <section
      id="places"
      aria-labelledby="places-title"
      className="relative overflow-clip bg-snow"
    >
      <Road stops={stops} />
      <h2 id="places-title" className="sr-only">
        Places along the road
      </h2>

      <div className="gutter relative mx-auto max-w-7xl space-y-40 pt-64 md:space-y-88 md:pt-[36rem]">
        {stops.map((place, index) => (
          <Fragment key={place.id}>
            <Stop place={place} flip={index % 2 === 1} night={index === stops.length - 1} />
            {place.id === "fairy-meadows" && <div id="fork" data-keep className="mx-auto max-w-3xl"><Fork id="fork" /></div>}
            {place.id === "skardu" && <div id="fork-two" data-keep className="mx-auto max-w-3xl"><Fork id="fork-two" /></div>}
          </Fragment>
        ))}
      </div>
      <div className="h-72 md:h-[30rem]" />

      <div aria-hidden="true" className="snowfall">
        {flakes.map((flake) => (
          <i key={flake.left} style={flake} />
        ))}
      </div>
    </section>
  );
}
