"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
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
    <section className="hero">
      <div className="hero-scene">
        <Image
          src="/images/opening-sky.webp"
          alt=""
          fill
          loading="eager"
          sizes={heroSizes}
        />
      </div>

      <motion.h1 style={{ y: sink }} className="hero-title">
        <span>KARAKORAM</span>
        <span className="sr-only"> Trails by Luqman</span>
      </motion.h1>

      {/* The same view of the 3D world without its sky: the peaks pass in front. */}
      <div className="hero-scene pointer-events-none">
        <Image
          src="/images/opening-front.webp"
          alt="Luqman's Prado setting out on the Karakoram Highway, with Nanga Parbat ahead"
          fill
          loading="eager"
          fetchPriority="high"
          sizes={heroSizes}
        />
      </div>

      <div className="hero-end absolute inset-x-0 bottom-0 h-1/12 bg-linear-to-b from-transparent to-asphalt" />

      <div className="gutter absolute inset-x-0 top-0 flex h-[calc(100svh-3.75rem)] items-end pb-5 md:pb-8">
        <div className="sign w-full max-w-md p-6 opacity-(--sign) sm:p-7">
          <p className="text-xl leading-snug font-bold text-balance sm:text-2xl">
            Trips through northern Pakistan with Luqman, who lives there.
          </p>

          <a
            href="#drive"
            className="plate mt-5 w-full bg-paint !text-xl text-tar hover:bg-white"
          >
            Drive the road
            <SignArrow className="ml-3 size-5 rotate-180" />
          </a>
          <p className="mt-3 text-lg">
            Scroll to take the wheel, and choose your way where the road forks.
          </p>
          <a
            href="#plan"
            className="mt-3 inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4 hover:text-paint"
          >
            Or go straight to planning a trip
          </a>
        </div>
      </div>
    </section>
  );
}
