"use client";

import { useEffect, useRef } from "react";

/**
 * Draws a road behind its parent section. It narrows from the full-width tarmac
 * above, then runs through every `[data-lane]` element in the section, and a car
 * drives along it as the page scrolls.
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

    let samples: { y: number; length: number }[] = [];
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
        return { length, y: route.getPointAtLength(length).y };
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
      </defs>

      <path data-part="mouth" className="fill-asphalt" />
      <path data-part="edges" className="stroke-paint" strokeWidth="4" />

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
    </svg>
  );
}
