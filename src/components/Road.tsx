"use client";

import { useEffect, useRef } from "react";
import { places } from "@/lib/places";
import { scatter, terrains } from "@/lib/scenery";
import SceneryDefs from "./SceneryDefs";

const altitudes = places.map((place) => Number(place.metres.replace(",", "")));

/**
 * Draws a road behind its parent section. It narrows from the full-width tarmac
 * above, then runs through every `[data-lane]` element in the section, and a car
 * drives along it as the page scrolls. The land around it changes with each stop,
 * from day at the first to night at the last and dawn at the bottom edge.
 */
export default function Road() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const section = svg?.parentElement;
    if (!svg || !section) return;

    const find = <T extends SVGElement>(name: string) =>
      svg.querySelector<T>(`[data-part="${name}"]`)!;

    const route = find<SVGPathElement>("route");
    const mouth = find<SVGPathElement>("mouth");
    const edges = find<SVGPathElement>("edges");
    const car = find<SVGGElement>("car");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    const beams = find<SVGGElement>("beams");
    const readout = find<SVGGElement>("readout");
    const metres = find<SVGTextElement>("metres");

    let samples: { x: number; y: number; length: number }[] = [];
    let heights: { y: number; metres: number }[] = [];
    let dusk = { from: 0, to: 1 };
    let dawn = { from: 0, to: 1 };
    let position = -1;
    let frame = 0;

    const draw = () => {
      const box = section.getBoundingClientRect();
      const width = box.width;
      const wide = width >= 768;
      const road = wide ? 112 : 34;
      const half = road / 2;

      const lanes = [...section.querySelectorAll("[data-lane]")].map((lane) => {
        const rect = lane.getBoundingClientRect();
        return {
          x: rect.left - box.left + rect.width / 2,
          top: rect.top - box.top,
          bottom: rect.bottom - box.top,
        };
      });
      if (!lanes.length) return;

      const first = lanes[0];
      const funnel = Math.round(first.top * 0.8);
      const left = first.x - half;
      const right = first.x + half;

      let line = `M${width / 2},0 C${width / 2},${funnel / 2} ${first.x},${funnel / 2} ${first.x},${funnel}`;
      lanes.forEach((lane, index) => {
        const before = lanes[index - 1];
        if (before) {
          // Long handles keep the bends wider than the road itself.
          const reach = (lane.top - before.bottom) * 0.68;
          line += ` C${before.x},${before.bottom + reach} ${lane.x},${lane.top - reach} ${lane.x},${lane.top}`;
        }
        // After the last stop the road runs on out of the section.
        const end = index === lanes.length - 1 ? box.height : lane.bottom;
        line += ` L${lane.x},${end}`;
      });

      svg.setAttribute("viewBox", `0 0 ${width} ${box.height}`);
      svg.style.setProperty("--road", `${road}`);
      svg.querySelectorAll("[data-line]").forEach((path) => {
        path.setAttribute("d", line);
      });

      const leftEdge = `M0,0 C0,${funnel * 0.6} ${left},${funnel * 0.4} ${left},${funnel}`;
      const rightEdge = `M${width},0 C${width},${funnel * 0.6} ${right},${funnel * 0.4} ${right},${funnel}`;
      const inset = wide ? 7 : 3;
      mouth.setAttribute(
        "d",
        `${leftEdge} V${funnel + 3} H${right} V${funnel} C${right},${funnel * 0.4} ${width},${funnel * 0.6} ${width},0 Z`,
      );
      edges.setAttribute(
        "d",
        `${leftEdge.replaceAll(`${left},`, `${left + inset},`)} ${rightEdge.replaceAll(`${right},`, `${right - inset},`)}`,
      );

      // The wide mouth covers the road until it has narrowed to a lane.
      const clip = find<SVGRectElement>("clip");
      clip.setAttribute("y", `${funnel}`);
      clip.setAttribute("width", `${width}`);
      clip.setAttribute("height", `${box.height}`);

      const total = route.getTotalLength();
      samples = Array.from({ length: 301 }, (_, index) => {
        const length = (total * index) / 300;
        const { x, y } = route.getPointAtLength(length);
        return { length, x, y };
      });

      heights = lanes.map((lane, index) => ({
        y: (lane.top + lane.bottom) / 2,
        metres: altitudes[index],
      }));

      // Ground colour, blending across the gaps between stops.
      const colours: [number, string][] = [];
      lanes.forEach((lane, index) => {
        const { ground } = terrains[places[index].id];
        colours.push([lane.top, ground], [lane.bottom, ground]);
      });
      const passu = lanes[lanes.length - 2];
      const pass = lanes[lanes.length - 1];
      const evening = pass.top - passu.bottom;
      dusk = { from: passu.bottom, to: pass.top };
      colours.splice(
        -2,
        0,
        [passu.bottom + evening * 0.3, "#f0935a"],
        [passu.bottom + evening * 0.55, "#a14f74"],
        [passu.bottom + evening * 0.8, "#35306a"],
      );
      const morning = box.height - pass.bottom;
      dawn = { from: pass.bottom, to: pass.bottom + morning * 0.6 };
      const haze = find<SVGRectElement>("haze");
      haze.setAttribute("y", `${box.height - morning * 0.3}`);
      haze.setAttribute("height", `${morning * 0.3 + 1}`);
      colours.push(
        [pass.bottom + morning * 0.3, "#3d4a86"],
        [pass.bottom + morning * 0.55, "#c98aa6"],
        [pass.bottom + morning * 0.76, "#ffd0a3"],
        [box.height, "#a3e4fc"],
      );
      const land = find<SVGLinearGradientElement>("land");
      land.setAttribute("y2", `${box.height}`);
      land.innerHTML = colours
        .map(
          ([y, colour]) =>
            `<stop offset="${(y / box.height).toFixed(5)}" stop-color="${colour}"/>`,
        )
        .join("");

      // The river runs through the gap before Passu, under the road.
      const hunza = lanes[lanes.length - 3];
      const gap = passu.top - hunza.bottom;
      const start = hunza.bottom + gap * (wide ? 0.24 : 0.5);
      const finish = hunza.bottom + gap * (wide ? 0.76 : 0.5);
      const water = wide ? 66 : 30;
      const river = `M-40,${start} C${width * 0.3},${start - 14} ${width * 0.42},${start + 10} ${width * 0.5},${(start + finish) / 2} S${width * 0.7},${finish + 14} ${width + 40},${finish}`;
      svg.style.setProperty("--water", `${water}`);
      svg.querySelectorAll<SVGPathElement>("[data-river]").forEach((path) => {
        path.setAttribute("d", river);
      });
      const stream = svg.querySelector<SVGPathElement>("[data-river]")!;
      const streamLength = stream.getTotalLength();
      const riverPoints = Array.from({ length: 61 }, (_, index) =>
        stream.getPointAtLength((streamLength * index) / 60),
      );

      // Bridge parapets: only the stretch of road that is over water.
      const deck = { from: Infinity, to: 0 };
      for (let length = 0; length < total; length += 4) {
        const point = route.getPointAtLength(length);
        if (point.y < hunza.bottom || point.y > passu.top) continue;
        const near = riverPoints.some(
          (water_) =>
            Math.hypot(water_.x - point.x, water_.y - point.y) < water * 0.75,
        );
        if (near) {
          deck.from = Math.min(deck.from, length);
          deck.to = Math.max(deck.to, length);
        }
      }
      if (deck.to) {
        svg.querySelectorAll<SVGPathElement>("[data-deck]").forEach((path) => {
          path.setAttribute(
            "stroke-dasharray",
            `0 ${deck.from} ${deck.to - deck.from} ${total}`,
          );
        });
      }

      const keepClear = [...section.querySelectorAll("[data-keep]")].map(
        (element) => {
          const rect = element.getBoundingClientRect();
          return {
            left: rect.left - box.left,
            right: rect.right - box.left,
            top: rect.top - box.top,
            bottom: rect.bottom - box.top,
          };
        },
      );
      const spot = svg.createSVGPoint();
      find<SVGGElement>("scenery").innerHTML = scatter({
        width,
        keepClear,
        zones: lanes.map((lane, index) => ({
          id: places[index].id,
          top: index ? (lanes[index - 1].bottom + lane.top) / 2 : 0,
          bottom: lanes[index + 1]
            ? (lane.bottom + lanes[index + 1].top) / 2
            : lane.bottom,
        })),
        lines: [
          { points: samples.filter((point) => point.y > funnel - 60), half: half },
          { points: riverPoints, half: water / 2 },
        ],
        blocked: (x, y) => {
          if (y > funnel) return false;
          spot.x = x;
          spot.y = y;
          return mouth.isPointInFill(spot);
        },
      });

      position = -1;
      schedule();
    };

    const lengthAt = (y: number) => {
      const next = samples.findIndex((sample) => sample.y >= y);
      if (next === -1) return samples[samples.length - 1].length;
      if (next === 0) return 0;
      const a = samples[next - 1];
      const b = samples[next];
      return a.length + ((y - a.y) / (b.y - a.y || 1)) * (b.length - a.length);
    };

    const drive = () => {
      frame = 0;
      if (!samples.length) return;

      const top = section.getBoundingClientRect().top;
      const target = still.matches
        ? samples[60].length
        : lengthAt(window.innerHeight * 0.6 - top);

      // Ease towards the target so the car pulls away and brakes.
      position =
        position < 0 || still.matches
          ? target
          : position + (target - position) * 0.14;

      const here = route.getPointAtLength(position);
      const back = route.getPointAtLength(Math.max(0, position - 12));
      const ahead = route.getPointAtLength(position + 12);
      const angle =
        (Math.atan2(ahead.y - back.y, ahead.x - back.x) * 180) / Math.PI - 90;
      const scale = section.clientWidth >= 768 ? 1 : 0.42;
      car.setAttribute(
        "transform",
        `translate(${here.x} ${here.y}) rotate(${angle}) scale(${scale})`,
      );

      // Headlights fade up through dusk and out again at dawn.
      const dark = (here.y - dusk.from) / (dusk.to - dusk.from);
      const light = (here.y - dawn.from) / (dawn.to - dawn.from);
      beams.style.opacity = `${Math.max(0, Math.min(1, dark * 1.6 - 0.4, 1 - light))}`;

      let next = heights.findIndex((height) => height.y >= here.y);
      if (next === -1) next = heights.length - 1;
      const above = heights[Math.max(0, next - 1)];
      const below = heights[next];
      const share =
        below.y === above.y
          ? 1
          : Math.min(1, (here.y - above.y) / (below.y - above.y));
      const altitude = above.metres + (below.metres - above.metres) * share;
      metres.textContent = `${Math.round(altitude).toLocaleString("en")} m`;
      readout.setAttribute("transform", `translate(${here.x + 70} ${here.y})`);

      if (Math.abs(target - position) > 0.5) schedule();
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(drive);
    };

    const resize = new ResizeObserver(draw);
    resize.observe(section);
    window.addEventListener("scroll", schedule, { passive: true });

    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      fill="none"
    >
      <defs>
        <clipPath id="road-lane">
          <rect data-part="clip" x="0" />
        </clipPath>
        <linearGradient
          id="land"
          data-part="land"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
        />
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffeeb0" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffeeb0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a3e4fc" stopOpacity="0" />
          <stop offset="0.85" stopColor="#a3e4fc" />
        </linearGradient>
        <SceneryDefs />
      </defs>

      <rect width="100%" height="100%" fill="url(#land)" />

      <path
        data-river
        stroke="#f4e6cc"
        style={{ strokeWidth: "calc(var(--water) * 1.35px)" }}
      />
      <path
        data-river
        stroke="#2f9db0"
        style={{ strokeWidth: "calc(var(--water) * 1px)" }}
      />
      <path
        data-river
        className="river-flow"
        stroke="#9fe0e2"
        strokeDasharray="46 74"
        strokeLinecap="round"
        style={{ strokeWidth: "calc(var(--water) * 0.07px)" }}
      />

      <g data-part="scenery" />

      <path data-part="mouth" className="fill-asphalt" />
      <path data-part="edges" className="stroke-paint" strokeWidth="4" />

      {/* Bridge parapets show either side of the tarmac. */}
      <path
        data-line
        data-deck
        stroke="#5c4a3a"
        strokeDasharray="0 99999"
        style={{ strokeWidth: "calc(var(--road) * 1.24px)" }}
      />
      <path
        data-line
        data-deck
        stroke="#e9e2d5"
        strokeDasharray="0 99999"
        style={{ strokeWidth: "calc(var(--road) * 1.16px)" }}
      />

      <g clipPath="url(#road-lane)">
        <path
          data-line
          className="stroke-asphalt"
          style={{ strokeWidth: "calc(var(--road) * 1px)" }}
        />
        <path
          data-line
          className="stroke-paint"
          style={{ strokeWidth: "calc(var(--road) * 0.9px)" }}
        />
        <path
          data-line
          className="stroke-asphalt"
          style={{ strokeWidth: "calc(var(--road) * 0.84px)" }}
        />
      </g>
      <path
        data-line
        data-part="route"
        stroke="#f3f3ef"
        strokeDasharray="26 30"
        style={{ strokeWidth: "calc(var(--road) * 0.035px)" }}
      />

      {/* A black Prado from above, nose pointing down the road. */}
      <g data-part="car">
        <g data-part="beams" opacity="0">
          <path d="M-18 40-62 260H14L-8 40Z" fill="url(#beam)" />
          <path d="M18 40 62 260H-14L8 40Z" fill="url(#beam)" />
        </g>
        <rect x="-19" y="-39" width="42" height="84" rx="10" fill="#000" opacity=".3" />
        <path d="M-25 12h6v7h-6zM19 12h6v7h-6z" fill="#1d1e20" />
        <rect x="-21" y="-42" width="42" height="84" rx="10" fill="#0c0d0f" />
        <path d="M-16 13Q0 20 16 13L14 5H-14Z" fill="#8fa9ba" />
        <path d="M-13-34H13L14-29H-14Z" fill="#6d8393" />
        <rect x="-15" y="-27" width="30" height="31" rx="4" fill="#24272b" />
        <path d="M-12-25V2M12-25V2" stroke="#8b9298" strokeWidth="2" />
        <path d="M-9 20-7 37M9 20 7 37" stroke="#34383d" strokeWidth="1.5" />
        <path d="M-18 36l8 4M18 36l-8 4" stroke="#fff3c4" strokeWidth="4" />
        <path d="M-18-40h7M18-40h-7" stroke="#d3262b" strokeWidth="3" />
      </g>

      {/* Rough altitude, read off between one stop and the next. */}
      <g data-part="readout" className="hidden md:block">
        <rect y="-17" width="88" height="34" rx="5" className="fill-tar" />
        <text
          data-part="metres"
          x="44"
          y="6.5"
          textAnchor="middle"
          className="fill-paint text-[17px] font-extrabold tabular-nums"
        />
      </g>

      {/* The road drives off into the morning sky. */}
      <rect data-part="haze" width="100%" fill="url(#haze)" />
    </svg>
  );
}
