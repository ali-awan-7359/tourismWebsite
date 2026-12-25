"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { places } from "@/lib/places";
import { heroSizes } from "@/lib/site";
import { SignArrow } from "./Navigation";

export default function Hero() {
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();

  // The title sinks slower than the page scrolls, so it sets behind the peaks.
  const sink = useTransform(scrollY, (y) =>
    reduceMotion ? "0px" : `min(${y * 0.55}px, 34vw)`,
  );

  return (
    <section id="home" className="hero">
      <div className="hero-scene">
        <Image
          src="/images/hero-sky.webp"
          alt=""
          fill
          loading="eager"
          sizes={heroSizes}
        />
        <Image
          src="/images/hero-clouds.webp"
          alt=""
          fill
          loading="eager"
          sizes={heroSizes}
          className="hero-clouds"
        />
      </div>

      <motion.h1 style={{ y: sink }} className="hero-title">
        <span>KARAKORAM</span>
        <span className="sr-only"> Trails by Luqman</span>
      </motion.h1>

      {/* The same view of the 3D world without its sky: the peaks pass in front. */}
      <div className="hero-scene pointer-events-none">
        <Image
          src="/images/hero-front.webp"
          alt="Luqman's Prado on the Karakoram Highway, heading for the Passu Cones"
          fill
          loading="eager"
          fetchPriority="high"
          sizes={heroSizes}
        />
      </div>

      <div className="absolute inset-x-0 bottom-0 h-1/12 bg-linear-to-b from-transparent to-asphalt" />

      <div className="gutter absolute inset-x-0 top-0 flex h-[calc(100svh-3.75rem)] items-end pb-5 md:pb-8">
        <div className="sign w-full max-w-md p-6 sm:p-7">
          <p className="text-xl leading-snug font-bold text-balance sm:text-2xl">
            Trips through northern Pakistan with Luqman, who lives there.
          </p>

          <ul className="mt-4 hidden border-t-2 border-white/40 pt-2 [@media(min-height:42rem)]:block">
            {places.slice(0, 4).map((place) => (
              <li key={place.id}>
                <a
                  href={`#${place.id}`}
                  className="flex min-h-11 items-center gap-3 text-lg font-bold hover:text-paint"
                >
                  <SignArrow className="size-5" />
                  <span className="pt-1">{place.name}</span>
                  <span lang="ur" dir="rtl" className="urdu ml-auto leading-none">
                    {place.urdu}
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <a
            href="#plan"
            className="plate mt-4 w-full bg-paint text-tar hover:bg-white"
          >
            Plan a trip
          </a>
        </div>
      </div>
    </section>
  );
}
