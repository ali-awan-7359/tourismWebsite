/** Smaller places round the stops on the Skardu road. They can go in a trip, but aren't on the drive. */
export type Nearby = { id: string; name: string; text: string };

export const nearby: { from: string; places: Nearby[] }[] = [
  {
    from: "Around the town",
    places: [
      { id: "kharpocho", name: "Kharpocho Fort", text: "The old fort on the rock above Skardu. A short, steep walk up, with the whole valley below." },
      { id: "nansoq", name: "Nansoq Village", text: "A small farming village behind the fort rock, reached on foot by a path above the Indus." },
      { id: "katpana", name: "Katpana Desert", text: "Sand dunes about 6 km from the centre, with a small lake among them. Good for sunset." },
      { id: "buddha-rock", name: "Manthal Buddha Rock", text: "A boulder about 3 km out of town, carved with a Buddha around the 8th century." },
      { id: "marsur-rock", name: "Marsur Rock", text: "A slab hanging out over the valley above Hussainabad. Allow at least half a day for the steep walk." },
    ],
  },
  {
    from: "Up into the hills",
    places: [
      { id: "satpara", name: "Satpara Lake", text: "A deep blue reservoir at 2,636 m, on the road up to Deosai." },
      { id: "sheosar", name: "Sheosar Lake", text: "At 4,142 m on the far side of the Deosai plains. Nanga Parbat shows behind it on a clear day." },
      { id: "soq", name: "Soq Valley", text: "Meadows and a clear river up a jeep track that leaves the road at Kachura." },
    ],
  },
  {
    from: "Shigar side",
    places: [
      { id: "blind-lake", name: "Blind Lake", text: "A still lake beside the Shigar river, hidden until you are almost on top of it." },
      { id: "chutron", name: "Chutron Hot Springs", text: "Hot water to soak in, up the Basha valley beyond Shigar." },
      { id: "askole", name: "Askole", text: "The last village on the road, where the walk to K2 base camp begins." },
    ],
  },
  {
    from: "Khaplu and Kharmang side",
    places: [
      { id: "hushe", name: "Hushe Valley", text: "Across the Shyok from Khaplu. The road climbs from village to village towards Masherbrum, 7,821 m." },
      { id: "manthokha", name: "Manthokha Waterfall", text: "About 55 m high, in a side valley off the Kharmang road." },
      { id: "khamosh", name: "Khamosh Waterfall", text: "Another tall fall in Kharmang, about 60 km from Skardu." },
    ],
  },
];

export const allNearby = nearby.flatMap((group) => group.places);
