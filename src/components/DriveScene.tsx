"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Drive, RouteId } from "@/drive";
import { note } from "@/lib/check";
import { legsOf, places, type ForkId, type Leg, type Place, type Road } from "@/lib/places";
import { heroSizes } from "@/lib/site";
import Days from "./Days";
import Fork from "./Fork";
import { useTrip } from "./Trip";

/** Points the altimeter reads between: the stops, and places passed on the way. */
type Mark = { id: string; name: string; metres: number };
const markOf = (place: Place): Mark => ({
  id: place.id,
  name: place.name,
  metres: Number(place.metres.replace(",", "")),
});

function marksOn(road: Road): Mark[] {
  const on = (leg: Leg) => places.filter((place) => place.leg === leg).map(markOf);
  return [
    { id: "raikot", name: "Raikot Bridge", metres: 1160 },
    ...on("start"),
    { id: "fork", name: "Jaglot", metres: 1400 },
    ...(road.first ? on(road.first) : []),
    ...(road.first === "south"
      ? [{ id: "fork-two", name: "the Shyok", metres: 2300 }, ...(road.last ? on(road.last) : [])]
      : []),
  ];
}

/** Dots on the climb chart: evenly spaced, higher places nearer the top. */
function chartOf(marks: Mark[]) {
  const all = marks.map((mark) => mark.metres);
  const lowest = Math.min(...all);
  const highest = Math.max(...all);
  const dots = marks.map((mark, index) => ({
    x: 8 + (index * 144) / (marks.length - 1),
    y: 40 - ((mark.metres - lowest) / (highest - lowest)) * 32,
  }));
  const climb = dots
    .map((dot, index) => {
      if (!index) return `M${dot.x},${dot.y}`;
      const before = dots[index - 1];
      const middle = (before.x + dot.x) / 2;
      return `C${middle},${before.y} ${middle},${dot.y} ${dot.x},${dot.y}`;
    })
    .join(" ");
  return { dots, climb };
}

/** The 3D world to build. Until a way is picked at a fork, the left one is laid. */
const worldFor = (road: Road): RouteId =>
  road.first === "south" ? (road.last ?? "khaplu") : "north";

function StopCard({ place, right }: { place: Place; right: boolean }) {
  const { chosen, toggle } = useTrip();
  const added = chosen.includes(place.id);
  /** On phones the card starts small, to leave the view clear. */
  const [open, setOpen] = useState(false);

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
            className={`stop-photo ${open ? "" : "max-md:hidden"}`}
          />
        )}
        <div className="p-4 md:p-7">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-3xl leading-[0.95] font-black tracking-tight md:text-5xl">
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
          <p className="mt-1 font-bold md:mt-2 md:text-sky">
            {place.region}, {place.metres} m
          </p>
          <p className="mt-2 leading-snug md:mt-3 md:leading-normal">{place.description}</p>
          <dl id={`${place.id}-more`} className={`mt-3 space-y-2 ${open ? "" : "max-md:hidden"}`}>
            <div>
              <dt className="inline font-extrabold">When to come: </dt>
              <dd className="inline">{place.when}</dd>
            </div>
            <div>
              <dt className="inline font-extrabold">While you&apos;re there: </dt>
              <dd className="inline">{place.see}.</dd>
            </div>
          </dl>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 md:mt-5">
            {!place.landmark && <button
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
            </button>}
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`${place.id}-more`}
              onClick={() => setOpen(!open)}
              className="min-h-11 font-bold underline decoration-2 underline-offset-4 md:hidden"
            >
              {open ? "Show less" : "Tell me more"}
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

/** Which side the card sits, opposite whatever there is to see. */
const cardRight = new Set(["fairy-meadows", "passu", "kachura", "skardu", "sarfaranga"]);

function Stretch({ leg, open }: { leg: Leg; open: boolean }) {
  return (
    <div hidden={!open}>
      {places
        .filter((place) => place.leg === leg)
        .map((place) => (
          <StopCard key={place.id} place={place} right={cardRight.has(place.id)} />
        ))}
    </div>
  );
}

/** Scrolls at a driver's pace, until the visitor takes over. */
function glide(to: number, time: number) {
  const from = window.scrollY;
  const began = performance.now();
  let frame = 0;
  const hands = ["wheel", "touchstart", "keydown", "pointerdown"];
  const stop = () => {
    cancelAnimationFrame(frame);
    hands.forEach((name) => window.removeEventListener(name, stop));
  };
  const move = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - began) / time));
    const eased = (1 - Math.cos(Math.PI * t)) / 2;
    window.scrollTo({ top: from + (to - from) * eased, behavior: "instant" });
    if (t < 1) frame = requestAnimationFrame(move);
    else stop();
  };
  hands.forEach((name) => window.addEventListener(name, stop, { passive: true }));
  frame = requestAnimationFrame(move);
}

/** Once a way is picked, scrolls on so the car pulls out of the junction. */
function driveOn(junction: HTMLElement) {
  const from = window.scrollY;
  window.setTimeout(() => {
    // Leave visitors who are already moving alone.
    if (Math.abs(window.scrollY - from) > 40) return;
    const bottom = junction.getBoundingClientRect().bottom + window.scrollY;
    glide(bottom - window.innerHeight * 0.3, 4200);
  }, 700);
}

function Junction({ id, open, going }: { id: ForkId; open: boolean; going: boolean }) {
  return (
    <div
      onClick={(event) => {
        if ((event.target as Element).closest("button")) driveOn(event.currentTarget);
      }}
      id={id} data-stop={id} hidden={!open} className="junction" data-going={going || undefined}>
      <Fork id={id} />
    </div>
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
  const ghostRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"waiting" | "ready">("waiting");
  const { road } = useTrip();
  const legs = legsOf(road);
  const complete = road.first === "north" || Boolean(road.first && road.last);
  const marksHere = useMemo(() => marksOn(road), [road]);
  const chart = useMemo(() => chartOf(marksHere), [marksHere]);
  /** What the running drive needs to know about the page as it is now. */
  const now = useRef({ road, marks: marksHere, dots: chart.dots });
  const changeRoad = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    now.current = { road, marks: marksHere, dots: chart.dots };
    changeRoad.current?.();
  }, [road, marksHere, chart]);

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
    let marks: { z: number; name: string; metres: number }[] = [];
    let end = 0;
    let built: RouteId;

    /** How much of the hero picture is left, and whether the live view matches it. */
    let shown = 1;
    let matching = true;

    const steer = () => {
      if (!drive || !route.length) return;
      // The picture is the first view of the drive, so nothing moves until it's gone.
      if (shown > 0.01) {
        drive.aim(route[0].z, 0);
        return;
      }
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

    /** The road a visitor is most likely to ask for next, built ahead of time. */
    const likely = (z: number): RouteId => {
      const { first, last } = now.current.road;
      if (built === "north") return last ?? "khaplu";
      const second = marks.find((mark) => mark.name === "the Shyok")?.z ?? 0;
      if (first === "south" && z < second + 700) return built === "khaplu" ? "kharmang" : "khaplu";
      return "north";
    };

    const move = (z: number, swung: number) => {
      const matched = swung < 0.01 && z > (route[0]?.z ?? z) - 0.3;
      if (matched !== matching) {
        matching = matched;
        dissolve();
      }
      if (marks.length < 2) return;
      if (z < -70) drive?.prepare(likely(z));
      const next = marks.findIndex((mark) => mark.z <= z);
      const to = next === -1 ? marks.length - 1 : next;
      const from = Math.max(0, to - 1);
      const share =
        to === from || next === -1
          ? 1
          : Math.min(1, Math.max(0, (z - marks[from].z) / (marks[to].z - marks[from].z)));
      const eased = share * share * (3 - 2 * share);
      const metres =
        marks[from].metres +
        (marks[to].metres - marks[from].metres) * (next === 0 ? 0 : eased);
      if (metresRef.current) {
        metresRef.current.textContent = Math.round(metres).toLocaleString("en");
      }
      if (nextRef.current) {
        const label = next === -1 ? "End of the road" : `Next: ${marks[next].name}`;
        if (nextRef.current.textContent !== label) {
          nextRef.current.textContent = label;
        }
      }
      const path = climbRef.current;
      const { dots } = now.current;
      if (path && dotRef.current) {
        const along = next === 0 ? 0 : (from + share) / (marks.length - 1);
        const x = dots[0].x + along * (dots[dots.length - 1].x - dots[0].x);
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
      const nearest = Math.min(...marks.slice(1).map((mark) => Math.abs(mark.z - z)));
      const room = window.innerWidth < 768 ? (nearest - 75) / 25 : 1;
      const shown = Math.min(1, room, (-60 - z) / 40, (z - end - 30) / 40);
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

        const measure = () => {
          marks = now.current.marks.flatMap((mark) => {
            const biome = three.biomes.find((item) => item.id === mark.id);
            return biome ? [{ z: biome.z, name: mark.name, metres: mark.metres }] : [];
          });
          end = three.END;
          const box = section.getBoundingClientRect();
          const top = box.top + window.scrollY;
          const screen = window.innerHeight;
          // The hero picture dissolves first, then the camera drops in behind the car.
          opening = { from: top + screen * 0.45, to: top + screen * 1.65 };
          route = [
            { y: top - screen * 0.1, z: three.START + 14 },
            // Parked until the live view has taken over from the picture.
            { y: top + screen * 0.45, z: three.START + 14 },
            { y: top + screen * 0.9, z: 18 },
            { y: top + screen * 1.6, z: -44 },
            { y: top + screen * 1.95, z: -78 },
          ];
          section.querySelectorAll<HTMLElement>("[data-stop]").forEach((stop) => {
            const rect = stop.getBoundingClientRect();
            const biome = three.biomes.find((item) => item.id === stop.dataset.stop);
            // On a road not taken.
            if (!rect.height) return;
            if (biome && stop.dataset.stop!.startsWith("fork")) {
              // Pull up at the junction and wait there for as long as the sign is up.
              route.push(
                { y: rect.top + window.scrollY - screen * 0.3, z: biome.z + 16 },
                { y: rect.bottom + window.scrollY - screen, z: biome.z + 15 },
              );
              return;
            }
            // On phones a stop is reached with its card low on the screen, below the view.
            const phone = window.innerWidth < 768;
            const middle = phone
              ? rect.top + window.scrollY - Math.max(80, screen - 352)
              : rect.top + window.scrollY + rect.height / 2 - screen / 2;
            // Creep past while the card is being read, then get moving again.
            const linger = phone ? screen * 0.14 : rect.height * 0.22;
            if (biome) {
              route.push(
                { y: middle - linger, z: biome.z + 7 },
                { y: middle + linger, z: biome.z - 7 },
              );
            }
          });
          const finale = section.querySelector("#days")!.getBoundingClientRect();
          if (finale.height) {
            route.push(
              { y: finale.top + window.scrollY - screen * 0.75, z: three.END },
              { y: top + box.height - screen * 0.95, z: three.FINISH },
            );
          }
          steer();
        };

        drive = three.createDrive(canvas, {
          fonts: { sans, urdu },
          stops: places,
          route: (built = worldFor(now.current.road)),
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
        changeRoad.current = () => {
          const next = worldFor(now.current.road);
          if (built !== next) {
            try {
              note(`Changing to the ${next} road`);
              const began = performance.now();
              built = next;
              drive!.take(next, (picture) => {
                // The view so far stays up as a still, then melts into the new road.
                const ghost = ghostRef.current;
                if (!ghost) return;
                ghost.width = picture.width;
                ghost.height = picture.height;
                ghost.getContext("2d")?.drawImage(picture, 0, 0);
                ghost.getAnimations().forEach((animation) => animation.cancel());
                ghost.animate({ opacity: [1, 1, 0], offset: [0, 0.08, 1] }, { duration: 700, easing: "ease-in-out" });
              });
              note(`Changed in ${Math.round(performance.now() - began)} ms`);
            } catch (error) {
              console.error("The new road could not be built.", error);
              note(`Could not change road: ${error}`);
              if (!gone) onFail();
              return;
            }
          }
          measure();
        };
        changeRoad.current();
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

    // The hero stays put under the top bar while it gives way to the drive, which
    // starts on the very same view, so only the words are seen to go. This follows the scroll but never hurries, however hard the wheel is spun.
    const hero = document.querySelector<HTMLElement>(".hero");
    let fading = 0;
    let faded = 0;
    const fade = (time: number) => {
      if (!hero) return;
      const gap = Math.max(0, Math.min(0.05, (time - faded) / 1000));
      faded = time;
      const past = -section.getBoundingClientRect().top / window.innerHeight;
      const goal = Math.min(1, Math.max(0, 1 - (past - 0.02) / 0.4));
      // Far down the page there is nothing to dissolve into.
      if (past > 2.6 || past < -0.6) shown = goal;
      // On the way back the picture waits for the car to be where it was taken,
      // unless the page has moved on above the drive and there is nothing behind it.
      const wait = goal > shown && !matching && past > 0;
      const pace = past > 0 ? gap / 0.8 : gap / 0.25;
      const move = wait ? 0 : (goal - shown) * (1 - Math.exp(-gap * (past > 0 ? 5 : 16)));
      shown += Math.min(pace, Math.max(-pace, move));
      if (Math.abs(goal - shown) < 0.004) shown = goal;
      hero.style.opacity = `${shown * shown * (3 - 2 * shown)}`;
      hero.style.setProperty("--sign", `${Math.max(0, 1 - (1 - shown) * 3)}`);
      hero.style.visibility = shown ? "" : "hidden";
      hero.style.pointerEvents = shown < 0.8 ? "none" : "";
      steer();
      fading = shown === goal || wait ? 0 : requestAnimationFrame(fade);
    };
    const dissolve = () => {
      if (fading) return;
      faded = performance.now();
      fading = requestAnimationFrame(fade);
    };
    dissolve();

    // "Drive the road" is a ride down to the car, not a jump.
    const ride = (event: MouseEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      const link = (event.target as Element).closest?.('a[href="#drive"]');
      const sign = document.getElementById("drive");
      if (!link || !sign) return;
      const to = sign.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.42 - 80;
      // From the planner, far below, it is only a link.
      if (window.scrollY > to) return;
      event.preventDefault();
      glide(to, 6500);
    };
    document.addEventListener("click", ride);

    window.addEventListener("scroll", dissolve, { passive: true });
    window.addEventListener("resize", dissolve);
    window.addEventListener("scroll", steer, { passive: true });
    document.addEventListener("visibilitychange", wake);
    return () => {
      gone = true;
      changeRoad.current = undefined;
      clearTimeout(timer);
      observer.disconnect();
      resizer?.disconnect();
      window.removeEventListener("scroll", steer);
      window.removeEventListener("scroll", dissolve);
      window.removeEventListener("resize", dissolve);
      cancelAnimationFrame(fading);
      document.removeEventListener("click", ride);
      hero?.removeAttribute("style");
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
        {/* The hero's peaks, already downloaded, stands in until the road is ready. */}
        <Image
          src="/images/opening-front.webp"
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
        <canvas ref={ghostRef} aria-hidden="true" className="drive-ghost" />
        {state === "waiting" && (
          <p className="sign drive-loading" role="status">
            Loading the road…
          </p>
        )}
        <div ref={hudRef} aria-hidden="true" className="altimeter">
          <p className="text-3xl leading-none font-black tracking-tight tabular-nums md:text-4xl">
            <span ref={metresRef}>1,160</span> m
          </p>
          <svg viewBox="0 0 160 46" className="mx-auto mt-1 w-32 md:w-40" fill="none">
            <path ref={climbRef} d={chart.climb} stroke="#fff" strokeWidth="2.5" />
            {chart.dots.map((dot) => (
              <circle key={dot.x} cx={dot.x} cy={dot.y} r="2.6" fill="#fff" />
            ))}
            <circle ref={dotRef} r="6" className="fill-paint stroke-tar" strokeWidth="2" />
          </svg>
          <p className="mt-1 text-sm font-bold">
            <span ref={nextRef}>Next: Fairy Meadows</span>
          </p>
        </div>
      </div>

      <div className="drive-content">
        <div className="drive-opening">
          <h2 id="places-title" className="sr-only">
            Places along the road
          </h2>
          <p id="drive" className="sign drive-line">
            The Karakoram Highway climbs north to the Chinese border. Near Jaglot
            a second road turns off for Skardu, and you choose which one to follow.
            <strong className="mt-3 block text-paint">Scroll to drive</strong>
          </p>
        </div>
        {/* Roads not taken stay in the page, hidden, so links and search can find them. */}
        <Stretch leg="start" open />
        <Junction id="fork" open going={road.first !== null} />
        <Stretch leg="north" open={legs.includes("north")} />
        <Stretch leg="south" open={legs.includes("south")} />
        <Junction id="fork-two" open={road.first === "south"} going={road.last !== null} />
        <Stretch leg="khaplu" open={legs.includes("khaplu")} />
        <Stretch leg="kharmang" open={legs.includes("kharmang")} />
        <div hidden={!complete}>
          <Days live />
        </div>
      </div>
    </section>
  );
}
