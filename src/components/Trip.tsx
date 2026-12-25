"use client";

import { createContext, useContext, useState } from "react";

type Trip = {
  chosen: string[];
  toggle: (id: string) => void;
  choose: (ids: string[]) => void;
};

const TripContext = createContext<Trip | null>(null);

/** Holds the places a visitor has picked, so the road and the planner agree. */
export function TripProvider({ children }: { children: React.ReactNode }) {
  const [chosen, setChosen] = useState<string[]>([]);

  const toggle = (id: string) =>
    setChosen((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );

  return <TripContext value={{ chosen, toggle, choose: setChosen }}>{children}</TripContext>;
}

export function useTrip() {
  const trip = useContext(TripContext);
  if (!trip) throw new Error("useTrip must be used inside TripProvider");
  return trip;
}
