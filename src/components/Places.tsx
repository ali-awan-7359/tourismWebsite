"use client";

import Image from "next/image";
import { places, type Place } from "@/lib/places";
import Road from "./Road";
import { useTrip } from "./Trip";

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

function Stop({ place, flip }: { place: Place; flip: boolean }) {
  const { chosen, toggle } = useTrip();
  const added = chosen.includes(place.id);
  const { photo } = place;

  return (
    <article
      id={place.id}
      className={`grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-5 md:gap-x-10 ${
        flip
          ? "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          : "md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
      }`}
    >
      <div data-lane className={flip ? "" : "md:order-2"} />

      <div className={flip ? "" : "md:justify-self-end"}>
        {photo && (
          <div
            className="relative"
            style={{ maxWidth: Math.min(photo.width, 680) }}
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
        {!photo && <Milestone place={place} />}

        <div className="mt-10 max-w-xl">
          <h3 className="heading">{place.name}</h3>
          <p className="mt-1 text-lg font-bold text-sky">{place.region}</p>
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
            <button
              type="button"
              aria-pressed={added}
              aria-label={`Add ${place.name} to my trip`}
              onClick={() => toggle(place.id)}
              className={`plate ${
                added
                  ? "bg-sign text-white hover:bg-tar"
                  : "bg-tar text-white hover:bg-sky"
              }`}
            >
              {added ? "Added to my trip" : "Add to my trip"}
            </button>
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

export default function Places() {
  return (
    <section
      id="places"
      aria-labelledby="places-title"
      className="relative overflow-clip bg-snow"
    >
      <Road />
      <h2 id="places-title" className="sr-only">
        Places along the road
      </h2>

      <div className="gutter relative mx-auto max-w-7xl space-y-24 pt-64 md:space-y-72 md:pt-[36rem]">
        {places.map((place, index) => (
          <Stop key={place.id} place={place} flip={index % 2 === 1} />
        ))}
      </div>
      <div className="h-28 md:h-40" />
    </section>
  );
}
