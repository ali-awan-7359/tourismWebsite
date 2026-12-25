"use client";

import { useRef } from "react";
import { useTrip } from "./Trip";

const links = [
  { label: "Places", href: "#places" },
  { label: "What you'll do", href: "#days" },
  { label: "Luqman", href: "#luqman" },
];

export default function Navigation() {
  const menuRef = useRef<HTMLDialogElement>(null);
  const { chosen } = useTrip();
  const close = () => menuRef.current?.close();

  return (
    <header className="gutter sticky top-0 z-50 flex h-15 items-center justify-between gap-4 bg-tar text-white">
      <a href="#home" className="pt-1 text-lg font-black tracking-tight">
        Karakoram Trails
      </a>

      <nav aria-label="Main" className="flex items-center gap-8">
        {links.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="hidden pt-1 font-semibold decoration-paint decoration-3 underline-offset-8 hover:underline md:block"
          >
            {link.label}
          </a>
        ))}

        <a
          href="#plan"
          className="plate !hidden !min-h-11 bg-paint text-tar hover:bg-white xs:!inline-flex"
        >
          Plan a trip
          {chosen.length > 0 && (
            <span>
              ({chosen.length}
              <span className="sr-only"> places chosen</span>)
            </span>
          )}
        </a>

        <button
          type="button"
          onClick={() => menuRef.current?.showModal()}
          className="-mr-2 min-h-11 px-2 pt-1 font-bold md:hidden"
        >
          Menu
        </button>
      </nav>

      <dialog ref={menuRef} aria-label="Menu" className="menu">
        <div className="gutter flex min-h-full flex-col pb-8">
          <div className="flex h-15 items-center justify-between">
            <span className="pt-1 text-lg font-black tracking-tight">
              Karakoram Trails
            </span>
            <button
              type="button"
              onClick={close}
              className="-mr-2 min-h-11 px-2 pt-1 font-bold"
            >
              Close
            </button>
          </div>

          <ul className="mt-auto">
            {[...links, { label: "Plan a trip", href: "#plan" }].map((link) => (
              <li key={link.href} className="border-t-2 border-white/40">
                <a
                  href={link.href}
                  onClick={close}
                  className="flex items-center justify-between pt-5 pb-3 text-4xl font-black tracking-tight"
                >
                  {link.label}
                  <SignArrow />
                </a>
              </li>
            ))}
          </ul>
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
