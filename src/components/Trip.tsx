"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { roadTo, type ForkId, type Road } from "@/lib/places";

type Trip = {
  chosen: string[];
  toggle: (id: string) => void;
  choose: (ids: string[]) => void;
  /** The way taken at each fork. */
  road: Road;
  take: (fork: ForkId, way: NonNullable<Road["first"] | Road["last"]>) => void;
};

const TripContext = createContext<Trip | null>(null);

/** Holds the places and roads a visitor has picked, so the whole page agrees. */
export function TripProvider({ children }: { children: React.ReactNode }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [road, setRoad] = useState<Road>({ first: null, last: null });

  // A link to a stop on a road not yet taken opens that road first.
  useEffect(() => {
    const open = (hash: string) => {
      const id = hash.slice(1);
      if (id) flushSync(() => setRoad((now) => roadTo(id, now)));
      return id;
    };
    const click = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.('a[href^="#"]');
      if (link) open(link.getAttribute("href")!);
    };
    // Arriving with a stop in the address.
    const timer = window.setTimeout(() => {
      const id = open(window.location.hash);
      if (id) document.getElementById(id)?.scrollIntoView();
    });
    document.addEventListener("click", click, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", click, true);
    };
  }, []);

  const toggle = (id: string) =>
    setChosen((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );

  const take: Trip["take"] = (fork, way) =>
    setRoad((now) => ({ ...now, [fork === "fork" ? "first" : "last"]: way }));

  return (
    <TripContext value={{ chosen, toggle, choose: setChosen, road, take }}>
      {children}
    </TripContext>
  );
}

export function useTrip() {
  const trip = useContext(TripContext);
  if (!trip) throw new Error("useTrip must be used inside TripProvider");
  return trip;
}
