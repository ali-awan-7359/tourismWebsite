"use client";

import { useEffect, useRef, useState } from "react";

const days = [
  {
    title: "Walk",
    text: "Trek through remote valleys, along glaciers and up to meadows that no road reaches.",
  },
  {
    title: "Drive",
    text: "Cross high passes and follow the Karakoram Highway, stopping whenever the view asks for it.",
  },
  {
    title: "Stay a while",
    text: "Spend time in the villages. The people are as good a reason to come as the peaks.",
  },
];

export default function Days() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);

  // Only download and play the film once it is nearly on screen.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stopped.current = true;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) video.pause();
        // Autoplay can be refused; the poster and Play button remain.
        else if (!stopped.current) video.play().catch(() => {});
      },
      { rootMargin: "200px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    stopped.current = !video.paused;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <section id="days" className="film relative">
      <div className="gutter relative z-10 mx-auto max-w-7xl pt-20 md:pt-28">
        <h2 className="heading max-w-4xl">Photographs only get you so far</h2>

        <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-3 md:gap-12">
          {days.map((day) => (
            <div key={day.title}>
              <h3 className="text-3xl font-black tracking-tight">
                {day.title}
              </h3>
              <p className="mt-2 max-w-sm text-lg">{day.text}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="film-frame md:-mt-[6vw]">
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          poster="/images/film-poster.jpg"
          aria-label="Clouds moving across Karakoram peaks"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="aspect-square w-full object-cover md:aspect-video"
        >
          <source src="/videos/hero.mp4" type="video/mp4" />
        </video>
      </div>

      <button
        type="button"
        onClick={toggle}
        className="plate absolute right-[max(1.25rem,4vw)] bottom-6 z-10 bg-white text-tar hover:bg-paint"
      >
        {playing ? "Pause film" : "Play film"}
      </button>
    </section>
  );
}
