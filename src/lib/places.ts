export const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** How a place is in a given month: 2 good, 1 possible, 0 usually shut by snow. */
export type Season = 0 | 1 | 2;

/** The stretches of road a place can be on. Both forks split off two of them. */
export type Leg = "start" | "north" | "south" | "khaplu" | "kharmang";

export type Place = {
  id: string;
  leg: Leg;
  /** Passed on the way, but not somewhere to plan a trip to. */
  landmark?: boolean;
  name: string;
  urdu: string;
  region: string;
  metres: string;
  /** January to December. */
  seasons: Season[];
  when: string;
  description: string;
  see: string;
  /** Width and height are the file's real pixels; photos are never shown larger. */
  photo?: { src: string; alt: string; width: number; height: number };
};

/** In road order, one road after the other. */
export const places: Place[] = [
  {
    id: "fairy-meadows",
    leg: "start",
    name: "Fairy Meadows",
    urdu: "فیری میڈوز",
    region: "Diamer",
    metres: "3,300",
    seasons: [0, 0, 0, 0, 1, 2, 2, 2, 2, 1, 0, 0],
    when: "June to September. Snow usually closes the track in winter.",
    description:
      "A jeep track from Raikot Bridge, then a walk up through the pines. At the top the trees open and Nanga Parbat fills the end of the meadow.",
    see: "The reflection pond, Raikot Glacier, the walk to Beyal Camp",
    photo: {
      src: "/images/fairy-meadows.jpeg",
      alt: "A rider on horseback beside a pond reflecting Nanga Parbat at Fairy Meadows",
      width: 469,
      height: 426,
    },
  },
  {
    id: "hunza",
    leg: "north",
    name: "Hunza",
    urdu: "ہنزہ",
    region: "Gilgit-Baltistan",
    metres: "2,500",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April for blossom, October for colour.",
    description:
      "Old villages and apricot orchards on terraces above the river, with seven-thousanders standing over the rooftops.",
    see: "Baltit and Altit forts, Karimabad bazaar, Attabad Lake",
    photo: {
      src: "/images/hunza.jpeg",
      alt: "Goats grazing under pink and white blossom in Hunza, below snow-covered peaks",
      width: 545,
      height: 563,
    },
  },
  {
    id: "passu",
    leg: "north",
    name: "Passu",
    urdu: "پسو",
    region: "Upper Hunza",
    metres: "2,400",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April to October.",
    description:
      "The highway runs straight at the Passu Cones, then swerves. It really does look like this from the car.",
    see: "Passu Cones, Hussaini suspension bridge, Borith Lake",
    photo: {
      src: "/images/passu-cones.jpg",
      alt: "The Karakoram Highway running towards the Passu Cones",
      width: 2400,
      height: 2400,
    },
  },
  {
    id: "khunjerab",
    leg: "north",
    name: "Khunjerab Pass",
    urdu: "درہ خنجراب",
    region: "Chinese border",
    metres: "4,693",
    seasons: [0, 0, 0, 1, 2, 2, 2, 2, 2, 1, 1, 0],
    when: "May to September.",
    description:
      "Past Passu the road keeps climbing until it reaches China. Bring a jacket, even in July.",
    see: "The border gate, and yaks and marmots on the way up if you are lucky",
  },
  {
    id: "basho",
    leg: "south",
    name: "Basho Meadows",
    urdu: "بشو",
    region: "Roundu",
    metres: "3,600",
    seasons: [0, 0, 0, 0, 1, 2, 2, 2, 2, 1, 0, 0],
    when: "June to September, when the jeep track is open.",
    description:
      "A rough jeep track leaves the highway at Basho bridge and climbs through pine forest. It comes out on open meadows with herders' huts and room for a tent.",
    see: "Sultanabad meadows, the pine forest, a night under the stars",
  },
  {
    id: "kachura",
    leg: "south",
    name: "Kachura Lakes",
    urdu: "کچورا",
    region: "Skardu",
    metres: "2,500",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April to October. The trees turn in autumn.",
    description:
      "Two lakes a short drive before Skardu. The lower one is better known as Shangrila, after the red-roofed resort on its shore.",
    see: "Shangrila, and the walk down to Upper Kachura Lake",
  },
  {
    id: "chunda",
    leg: "south",
    name: "Chunda Valley",
    urdu: "چندا",
    region: "Skardu",
    metres: "2,500",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April for late blossom, June to September for the meadows.",
    description:
      "A narrow road climbs to orchards and terraced fields high above the Skardu valley. Being higher, it blossoms after the town does.",
    see: "The view back over Skardu and the Indus, the upper village, the meadows above it",
  },
  {
    id: "airport",
    leg: "south",
    landmark: true,
    name: "Skardu Airport",
    urdu: "سکردو ایئرپورٹ",
    region: "Skardu valley",
    metres: "2,230",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "All year, when the sky is clear.",
    description:
      "The quick way in. Flights land here on the open valley floor, west of the town. They need clear weather, so keep a spare day in your plan.",
    see: "The mountains on both sides as you come in to land",
  },
  {
    id: "skardu",
    leg: "south",
    name: "Skardu",
    urdu: "سکردو",
    region: "Baltistan",
    metres: "2,230",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April to October. Come in winter to see snow lying on the sand dunes.",
    description:
      "Where Luqman lives, and the way in to the biggest mountains in the country. The valley floor is wide enough to hold a river, a town and a cold desert.",
    see: "Kharpocho fort, the Katpana dunes, and the places around the town listed further down",
    photo: {
      src: "/images/skardu.jpeg",
      alt: "Snow lying over sand dunes near Skardu, with white mountains behind",
      width: 734,
      height: 418,
    },
  },
  {
    id: "deosai",
    leg: "south",
    name: "Deosai Plains",
    urdu: "دیوسائی",
    region: "Deosai National Park",
    metres: "4,100",
    seasons: [0, 0, 0, 0, 0, 1, 2, 2, 2, 1, 0, 0],
    when: "July to September. Snow shuts the road for most of the year.",
    description:
      "The road climbs past Satpara Lake to one of the highest plains in the world. No trees, just grass, streams and wildflowers, and brown bears if you are lucky.",
    see: "Satpara Lake on the way up, the bridge at Bara Pani, Sheosar Lake",
  },
  {
    id: "sarfaranga",
    leg: "south",
    name: "Sarfaranga Desert",
    urdu: "سرفرنگا",
    region: "Shigar",
    metres: "2,300",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April to October. Ask about the jeep rally, as its dates move.",
    description:
      "A cold desert beside the Indus, on the road to Shigar. High white sand, snowy mountains behind it, and jeeps to take you over the dunes.",
    see: "A jeep ride over the dunes, and sunset from the top of one",
  },
  {
    id: "shigar",
    leg: "south",
    name: "Shigar",
    urdu: "شگر",
    region: "Shigar valley",
    metres: "2,300",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April to October.",
    description:
      "A green valley of orchards and old wooden mosques, and the way in to K2. The fort was built on a boulder in the 17th century and is now a hotel.",
    see: "Shigar Fort, Amburiq mosque, the lanes of the old village",
  },
  {
    id: "khaplu",
    leg: "khaplu",
    name: "Khaplu",
    urdu: "خپلو",
    region: "Ghanche",
    metres: "2,600",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April to October.",
    description:
      "The old seat of the rulers of Khaplu, on the Shyok river. Their palace is now a hotel, with its carved wooden balconies still in place.",
    see: "Khaplu Palace, and Chaqchan mosque, built in 1370",
  },
  {
    id: "kharmang",
    leg: "kharmang",
    name: "Kharmang",
    urdu: "کھرمنگ",
    region: "Kharmang",
    metres: "2,500",
    seasons: [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "May to October.",
    description:
      "The road stays with the Indus into a narrow green valley. At Manthokha a waterfall drops about 55 metres down the rock.",
    see: "Manthokha waterfall, and the villages along the Indus",
  },
];

/** Places to plan a trip to. */
export const destinations = places.filter((place) => !place.landmark);

/** The way chosen at each fork, or null where nothing is chosen yet. */
export type Road = {
  first: "north" | "south" | null;
  last: "khaplu" | "kharmang" | null;
};
export type ForkId = "fork" | "fork-two";

export const forks: Record<
  ForkId,
  {
    title: string;
    text: string;
    ways: { takes: NonNullable<Road["first"] | Road["last"]>; name: string; stops: string }[];
  }
> = {
  fork: {
    title: "Which way?",
    text: "Near Jaglot, the Skardu road leaves the Karakoram Highway.",
    ways: [
      { takes: "north", name: "Khunjerab Pass", stops: "Hunza, Passu and the Chinese border" },
      { takes: "south", name: "Skardu", stops: "Deosai, Shigar, then Khaplu or Kharmang" },
    ],
  },
  "fork-two": {
    title: "The road splits again",
    text: "East of Skardu, one road follows the Shyok and the other the Indus.",
    ways: [
      { takes: "khaplu", name: "Khaplu", stops: "The palace and an old wooden mosque" },
      { takes: "kharmang", name: "Kharmang", stops: "Manthokha waterfall" },
    ],
  },
};

/** The stretches that are open once these choices are made. */
export const legsOf = ({ first, last }: Road): Leg[] =>
  first === "south"
    ? ["start", "south", ...(last ? [last] : [])]
    : ["start", ...(first ? [first] : [])];

/** The choices that lead to a place. */
export function roadTo(id: string, now: Road): Road {
  const leg = places.find((place) => place.id === id)?.leg;
  if (leg === "north") return { ...now, first: "north" };
  if (leg === "south") return { ...now, first: "south" };
  if (leg === "khaplu" || leg === "kharmang") return { first: "south", last: leg };
  if (id === "fork-two") return { ...now, first: "south" };
  // The last shot plays at the end of any finished road.
  if (id === "days" && !now.first) return { ...now, first: "north" };
  if (id === "days" && now.first === "south" && !now.last) return { ...now, last: "khaplu" };
  return now;
}
