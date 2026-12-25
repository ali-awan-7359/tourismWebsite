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

export type Place = {
  id: string;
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

/** In road order, starting from Luqman's home town. */
export const places: Place[] = [
  {
    id: "skardu",
    name: "Skardu",
    urdu: "سکردو",
    region: "Baltistan",
    metres: "2,230",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April to October. Come in winter to see snow lying on the sand dunes.",
    description:
      "Where Luqman lives, and the way in to the biggest mountains in the country. The valley floor is wide enough to hold a river, a town and a cold desert.",
    see: "Katpana dunes, Upper Kachura Lake, Deosai plains in summer",
    photo: {
      src: "/images/skardu.jpeg",
      alt: "Snow lying over sand dunes near Skardu, with white mountains behind",
      width: 734,
      height: 418,
    },
  },
  {
    id: "fairy-meadows",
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
    name: "Passu",
    urdu: "پسو",
    region: "Upper Hunza",
    metres: "2,400",
    seasons: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1],
    when: "April to October.",
    description:
      "The highway runs straight at the Passu Cones, then swerves. It is the photograph at the top of this page, and it looks like that from the car.",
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
];
