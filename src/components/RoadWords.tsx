/** The hero photo's tarmac carries on here, with lettering painted on it. */
export default function RoadWords() {
  return (
    <section className="overflow-clip bg-asphalt pb-20 text-white">
      <div className="dash mx-auto h-28 md:h-44" />

      <div className="painted pt-24 pb-10 md:pt-[14vw]">
        <p className="text-[19vw] md:text-[17vw]">
          GO
          <br />
          FURTHER
        </p>
      </div>

      <div className="dash mx-auto mt-6 h-28 md:h-44" />

      <p className="gutter mx-auto mt-16 max-w-4xl text-center text-2xl leading-snug font-semibold text-balance md:text-4xl">
        The Karakoram Highway climbs from the plains to the Chinese border.
        These are the places we&apos;d stop, or turn off, along the way.
      </p>
    </section>
  );
}
