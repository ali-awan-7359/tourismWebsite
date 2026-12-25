"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import Days from "./Days";
import DriveScene from "./DriveScene";
import Places from "./Places";
import RoadWords from "./RoadWords";

let supported: boolean | undefined;

/** 3D needs WebGL 2, and is skipped for people who ask for less motion. */
function canDrive() {
  if (supported === undefined) {
    const context = document.createElement("canvas").getContext("webgl2");
    supported = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return (
    supported &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const subscribe = (update: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
};

/** Everything between the hero and Luqman: a 3D drive, or a drawn map. */
export default function Journey() {
  const drive = useSyncExternalStore(subscribe, canDrive, () => true);

  const [losses, setLosses] = useState(0);
  // Leave the graphics driver a moment to recover before asking again.
  const recover = useCallback(() => {
    window.setTimeout(() => setLosses((count) => count + 1), 400);
  }, []);

  const giveUp = useCallback(() => setLosses(3), []);

  // A new key means a new canvas. After three losses, settle for the map.
  if (drive && losses < 3) {
    return <DriveScene key={losses} onLost={recover} onFail={giveUp} />;
  }
  return (
    <>
      <RoadWords />
      <Places />
      <Days />
    </>
  );
}
