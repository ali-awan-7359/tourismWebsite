"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { destinations, type Leg } from "@/lib/places";
import { useTrip } from "./Trip";

const links = [
  { label: "The drive", id: "places" },
  { label: "What you'll do", id: "days" },
  { label: "Luqman", id: "luqman" },
];

const roads: { name: string; legs: Leg[] }[] = [
  { name: "Karakoram Highway", legs: ["start", "north"] },
  { name: "Skardu road", legs: ["south", "khaplu", "kharmang"] },
];

/** The section crossing the upper part of the screen, for the top bar. */
function useCurrentSection() {
  const [current, setCurrent] = useState("");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id);
          else {
            setCurrent((id) => (id === entry.target.id ? "" : id));
          }
        }
      },
      { rootMargin: "-30% 0px -69% 0px" },
    );
    [...links.map((link) => link.id), "plan"].forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  return current;
}

function Brand() {
  return (
    <>
      <svg viewBox="0 0 26 32" aria-hidden="true" className="h-8 w-auto">
        <path d="M0 32V13a13 13 0 0 1 26 0v19Z" fill="#fff" />
        <path d="M0 14v-1a13 13 0 0 1 26 0v1Z" className="fill-paint" />
        <path d="m3 28 7-10 4 5 3-4 6 9Z" className="fill-tar" />
      </svg>
      <span className="pt-1 text-lg leading-none font-black tracking-tight">
        Karakoram Trails
      </span>
    </>
  );
}

export default function Navigation() {
  const menuRef = useRef<HTMLDialogElement>(null);
  const { chosen } = useTrip();
  const current = useCurrentSection();
  const close = () => menuRef.current?.close();
  const count = chosen.length > 0 && (
    <span>
      ({chosen.length}
      <span className="sr-only"> places chosen</span>)
    </span>
  );

  return (
    <header className="gutter sticky top-0 z-50 flex h-15 items-center justify-between gap-4 bg-tar text-white">
      <a href="#home" className="flex min-h-11 items-center gap-3">
        <Brand />
      </a>

      <nav aria-label="Main" className="flex h-full items-center gap-8">
        {links.map((link) => (
          <a
            key={link.id}
            href={`#${link.id}`}
            aria-current={current === link.id ? "location" : undefined}
            className="hidden h-full items-center border-b-4 border-transparent pt-2 font-bold transition-colors hover:text-paint aria-[current]:border-paint md:flex"
          >
            {link.label}
          </a>
        ))}

        <a
          href="#plan"
          className="plate !hidden !min-h-11 bg-paint text-tar hover:bg-white md:!inline-flex"
        >
          Plan a trip {count}
        </a>

        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => menuRef.current?.showModal()}
          className="plate !min-h-11 bg-sign text-white shadow-[inset_0_0_0_2px_#fff] md:!hidden"
        >
          Menu
        </button>
      </nav>

      <dialog ref={menuRef} aria-label="Menu" className="menu">
        <Image
          src="/images/opening-front.webp"
          alt=""
          fill
          sizes="100vh"
          className="object-cover object-top"
        />

        <div className="relative flex min-h-full flex-col">
          <div className="gutter sticky top-0 z-10 flex h-15 shrink-0 items-center justify-between bg-tar">
            <a
              href="#home"
              onClick={close}
              className="flex min-h-11 items-center gap-3"
            >
              <Brand />
            </a>
            <button
              type="button"
              onClick={close}
              className="plate !min-h-11 bg-white text-tar"
            >
              Close
            </button>
          </div>

          <div className="signpost">
            <nav aria-label="Menu" className="relative grid gap-3">
              <div className="sign board px-6 pt-5 pb-4">
                <a
                  href="#places"
                  onClick={close}
                  className="block text-3xl font-black tracking-tight"
                >
                  Drive the road
                </a>
                {roads.map((road) => (
                <ul key={road.name} aria-label={road.name} className="menu-road mt-2">
                  {destinations.filter((place) => road.legs.includes(place.leg)).map((place) => (
                    <li key={place.id}>
                      <a
                        href={`#${place.id}`}
                        onClick={close}
                        className="flex min-h-10 items-center gap-3 pl-9 text-lg font-bold"
                      >
                        <span className="pt-1">{place.name}</span>
                        <span className="ml-auto pt-1 text-base font-semibold whitespace-nowrap tabular-nums">
                          {place.metres} m
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
                ))}
              </div>

              {links.slice(1).map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={close}
                  className="sign board flex min-h-16 items-center justify-between px-6 text-2xl font-black tracking-tight"
                >
                  <span className="pt-1">{link.label}</span>
                  <SignArrow className="size-6 rotate-90" />
                </a>
              ))}

              <a
                href="#plan"
                onClick={close}
                className="board flex min-h-16 items-center justify-between rounded-[14px] bg-paint px-6 text-2xl font-black tracking-tight text-tar"
              >
                <span className="pt-1">Plan a trip {count}</span>
                <SignArrow className="size-6 rotate-90" />
              </a>
            </nav>
          </div>
        </div>
      </dialog>
    </header>
  );
}

/** The blunt straight-ahead arrow from highway direction signs. */
export function SignArrow({ className = "size-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="currentColor"
      className={`shrink-0 ${className}`}
    >
      <path d="M12 1 22 12h-6v11H8V12H2z" />
    </svg>
  );
}
