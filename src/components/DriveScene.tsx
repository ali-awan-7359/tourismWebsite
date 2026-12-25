"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Drive } from "@/drive";
import { note } from "@/lib/check";
import { places, type Place } from "@/lib/places";
import { heroSizes } from "@/lib/site";
import Days from "./Days";
import { useTrip } from "./Trip";

const metresOf = (place: Place) => Number(place.metres.replace(",", ""));
const lowest = Math.min(...places.map(metresOf));
const highest = Math.max(...places.map(metresOf));

/** Dots on the climb chart: evenly spaced, higher places nearer the top. */
const chart = places.map((place, index) => ({
  x: 8 + index * 36,
  y: 40 - ((metresOf(place) - lowest) / (highest - lowest)) * 32,
}));
const climb = chart
  .map((dot, index) => {
    if (!index) return `M${dot.x},${dot.y}`;
    const before = chart[index - 1];
    const middle = (before.x + dot.x) / 2;
    return `C${middle},${before.y} ${middle},${dot.y} ${dot.x},${dot.y}`;
  })
  .join(" ");

function StopCard({ place, right }: { place: Place; right: boolean }) {
  const { chosen, toggle } = useTrip();
  const added = chosen.includes(place.id);

  return (
    <article id={place.id} data-stop={place.id} className="stop">
      <div className={`stop-card ${right ? "md:ml-auto" : ""}`}>
        {place.photo && (
          <Image
            src={place.photo.src}
            alt={place.photo.alt}
            width={place.photo.width}
            height={place.photo.height}
            sizes="(max-width: 767px) 92vw, 440px"
            className="stop-photo"
          />
        )}
        <div className="p-6 md:p-7">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-4xl leading-[0.95] font-black tracking-tight md:text-5xl">
              {place.name}
            </h3>
            <span
              lang="ur"
              dir="rtl"
              className="urdu shrink-0 text-xl leading-none font-bold"
            >
              {place.urdu}
            </span>
          </div>
          <p className="mt-2 font-bold text-sky">
            {place.region}, {place.metres} m
          </p>
          <p className="mt-3">{place.description}</p>
          <dl className="mt-3 space-y-2">
            <div>
              <dt className="inline font-extrabold">When to come: </dt>
              <dd className="inline">{place.when}</dd>
            </div>
            <div>
              <dt className="inline font-extrabold">While you&apos;re there: </dt>
              <dd className="inline">{place.see}.</dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              aria-pressed={added}
              aria-label={`Add ${place.name} to my trip`}
              onClick={() => toggle(place.id)}
              className={`plate ${
                added
                  ? "bg-sign text-white hover:bg-tar"
                  : "bg-paint text-tar hover:bg-tar hover:text-white"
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

export default function DriveScene({
  onLost,
  onFail,
}: {
  onLost: () => void;
  onFail: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const metresRef = useRef<HTMLSpanElement>(null);
  const nextRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const climbRef = useRef<SVGPathElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"waiting" | "ready">("waiting");

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    // Ask for the 3D code at once, so it isn't queued behind pictures and fonts.
    const code = import("@/drive");
    code.catch(() => {}); // start() reports a failed download.

    let drive: Drive | undefined;
    let gone = false;
    let visible = false;
    let warmed = false;
    /** Scroll position to place on the road, as straight-line steps. */
    let route: { y: number; z: number }[] = [];
    let opening = { from: 0, to: 1 };
    let marks: number[] = [];

    const steer = () => {
      if (!drive || !route.length) return;
      const y = window.scrollY;
      let next = route.findIndex((step) => step.y >= y);
      if (next === -1) next = route.length - 1;
      const b = route[next];
      const a = route[Math.max(0, next - 1)];
      const t = a === b ? 0 : (y - a.y) / (b.y - a.y || 1);
      drive.aim(
        a.z + (b.z - a.z) * t,
        (y - opening.from) / (opening.to - opening.from),
      );
    };

    const move = (z: number) => {
      const next = marks.findIndex((mark) => mark <= z);
      const to = next === -1 ? places.length - 1 : next;
      const from = Math.max(0, to - 1);
      const share =
        to === from || next === -1
          ? 1
          : Math.min(1, Math.max(0, (z - marks[from]) / (marks[to] - marks[from])));
      const eased = share * share * (3 - 2 * share);
      const metres =
        metresOf(places[from]) +
        (metresOf(places[to]) - metresOf(places[from])) * (next === 0 ? 0 : eased);
      if (metresRef.current) {
        metresRef.current.textContent = Math.round(metres).toLocaleString("en");
      }
      if (nextRef.current) {
        const label = next === -1 ? "Top of the road" : `Next: ${places[next].name}`;
        if (nextRef.current.textContent !== label) {
          nextRef.current.textContent = label;
        }
      }
      const path = climbRef.current;
      if (path && dotRef.current) {
        const along = next === 0 ? 0 : (from + share) / (places.length - 1);
        const x = chart[0].x + along * (chart[chart.length - 1].x - chart[0].x);
        // The curve only ever moves right, so home in on the matching point.
        let low = 0;
        let high = path.getTotalLength();
        for (let i = 0; i < 9; i++) {
          const middle = (low + high) / 2;
          if (path.getPointAtLength(middle).x < x) low = middle;
          else high = middle;
        }
        const spot = path.getPointAtLength(low);
        dotRef.current.setAttribute("cx", `${spot.x}`);
        dotRef.current.setAttribute("cy", `${spot.y}`);
      }
      // On phones the cards fill the screen, so the reading steps aside for them.
      const nearest = Math.min(...marks.map((mark) => Math.abs(mark - z)));
      const room = window.innerWidth < 768 ? (nearest - 75) / 25 : 1;
      const shown = Math.min(1, room, (-60 - z) / 40, (z + 1470) / 40);
      hudRef.current?.style.setProperty("opacity", `${Math.max(0, shown)}`);
    };

    const wake = () => {
      if (warmed) drive?.run(visible && !document.hidden);
    };

    const start = async () => {
      try {
        note("Fetching the 3D code");
        const styles = getComputedStyle(document.documentElement);
        const sans = getComputedStyle(document.body).fontFamily;
        const urdu = styles.getPropertyValue("--font-nastaliq") || "serif";
        const [three] = await Promise.all([
          code,
          // The painted words can fall back to another font; the road can't wait.
          Promise.race([
            Promise.allSettled([
              document.fonts.load(`900 100px ${sans}`, "GO FURTHER 0123456789"),
              document.fonts.load(`700 46px ${urdu}`, places.map((p) => p.urdu).join("")),
            ]),
            new Promise((resolve) => setTimeout(resolve, 2500)),
          ]),
        ]);
        if (gone) return;
        note("3D code and fonts here, building the road");
        marks = three.biomes.map((biome) => biome.z);

        const measure = () => {
          const box = section.getBoundingClientRect();
          const top = box.top + window.scrollY;
          const screen = window.innerHeight;
          opening = { from: top - 20, to: top + screen * 1.15 };
          route = [
            { y: top - screen * 0.35, z: three.START + 12 },
            { y: top + screen * 0.55, z: -12 },
            { y: top + screen * 1.2, z: -78 },
          ];
          section.querySelectorAll<HTMLElement>("[data-stop]").forEach((stop) => {
            const rect = stop.getBoundingClientRect();
            const biome = three.biomes.find((item) => item.id === stop.dataset.stop);
            const middle = rect.top + window.scrollY + rect.height / 2 - screen / 2;
            // Creep past while the card is being read, then get moving again.
            const linger = rect.height * 0.22;
            if (biome) {
              route.push(
                { y: middle - linger, z: biome.z + 7 },
                { y: middle + linger, z: biome.z - 7 },
              );
            }
          });
          const finale = section.querySelector("#days")!.getBoundingClientRect();
          route.push(
            { y: finale.top + window.scrollY - screen * 0.75, z: three.END },
            { y: top + box.height - screen * 0.95, z: three.FINISH },
          );
          steer();
        };

        drive = three.createDrive(canvas, {
          fonts: { sans, urdu },
          stops: places,
          onMove: move,
          onReady: () => {
            setState("ready");
            note(`First picture drawn. ${drive?.describe()}`);
            window.setTimeout(() => {
              if (!gone) note(`Three seconds later: ${drive?.describe()}`);
            }, 3000);
          },
        });
        measure();
        note("Road built, preparing the graphics chip");
        // Some phones never report that they are done, so do not wait for ever.
        await Promise.race([
          drive.warm(),
          new Promise((resolve) => setTimeout(resolve, 6000)),
        ]);
        if (gone) return;
        warmed = true;
        note(`Prepared. ${drive.describe()}. On screen: ${visible}`);
        wake();
        resizer = new ResizeObserver(() => {
          drive?.resize();
          measure();
        });
        resizer.observe(section);
        resizer.observe(canvas);
      } catch (error) {
        console.error("The 3D drive could not start.", error);
        note(`Could not start: ${error}`);
        if (!gone) onFail();
      }
    };

    let resizer: ResizeObserver | undefined;
    // Build the road once the hero has settled; draw only while on screen.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    observer.observe(section);
    const timer = window.setTimeout(() => void start(), 900);
    // Graphics memory can be taken away at any time; the parent starts afresh.
    const lost = () => {
      note("The phone took the graphics memory back");
      if (!gone) onLost();
    };
    canvas.addEventListener("webglcontextlost", lost);

    window.addEventListener("scroll", steer, { passive: true });
    document.addEventListener("visibilitychange", wake);
    return () => {
      gone = true;
      clearTimeout(timer);
      observer.disconnect();
      resizer?.disconnect();
      window.removeEventListener("scroll", steer);
      canvas.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", wake);
      drive?.dispose();
    };
  }, [onLost, onFail]);

  return (
    <section
      ref={sectionRef}
      id="places"
      aria-labelledby="places-title"
      className="drive"
    >
      <div className="drive-stage">
        {/* The hero's photo, already downloaded, stands in until the road is ready. */}
        <Image
          src="/images/passu-cones.jpg"
          alt=""
          fill
          sizes={heroSizes}
          className="drive-standin"
        />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={state === "ready" ? "opacity-100" : "opacity-0"}
        />
        {state === "waiting" && (
          <p className="sign drive-loading" role="status">
            Loading the road…
          </p>
        )}
        <div ref={hudRef} aria-hidden="true" className="altimeter">
          <p className="text-3xl leading-none font-black tracking-tight tabular-nums md:text-4xl">
            <span ref={metresRef}>{places[0].metres}</span> m
          </p>
          <svg viewBox="0 0 160 46" className="mx-auto mt-1 w-32 md:w-40" fill="none">
            <path ref={climbRef} d={climb} stroke="#fff" strokeWidth="2.5" />
            {chart.map((dot) => (
              <circle key={dot.x} cx={dot.x} cy={dot.y} r="3" fill="#fff" />
            ))}
            <circle ref={dotRef} r="6" className="fill-paint stroke-tar" strokeWidth="2" />
          </svg>
          <p className="mt-1 text-sm font-bold">
            <span ref={nextRef}>Next: {places[0].name}</span>
          </p>
        </div>
      </div>

      <div className="drive-content">
        <div className="drive-opening">
          <h2 id="places-title" className="sr-only">
            Places along the road
          </h2>
          <p className="sign drive-line">
            The Karakoram Highway climbs from the plains to the Chinese border.
            These are the places we&apos;d stop, or turn off, along the way.
          </p>
        </div>
        {places.map((place, index) => (
          <StopCard key={place.id} place={place} right={index % 2 === 1} />
        ))}
        <Days live />
      </div>
    </section>
  );
}
