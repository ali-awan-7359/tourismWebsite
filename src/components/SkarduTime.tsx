"use client";

import { useSyncExternalStore } from "react";

const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Karachi",
});

const subscribe = (update: () => void) => {
  const timer = setInterval(update, 10_000);
  return () => clearInterval(timer);
};

/** Tells people abroad whether Luqman is likely to be awake. */
export default function SkarduTime() {
  const time = useSyncExternalStore(
    subscribe,
    () => clock.format(new Date()),
    () => null,
  );

  return (
    <p className="mt-4 min-h-7 font-semibold">
      {time && `It's ${time} in Skardu right now.`}
    </p>
  );
}
