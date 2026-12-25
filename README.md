# Karakoram Trails by Luqman

Website for Karakoram Trails, which runs trips through northern Pakistan from Skardu.
The page is laid out as a drive up the Karakoram Highway and ends in a trip planner
that writes a WhatsApp message to Luqman.

Live site: https://tourism-website-five-chi.vercel.app

## Run it

Needs Node.js 20.9 or newer.

```bash
npm ci
npm run dev      # http://localhost:3000
npm run dev -- -p 3117   # if port 3000 is taken
```

Before pushing:

```bash
npm run lint
npm run build
```

The build downloads the fonts from Google, so it needs an internet connection.

## Change the content

| To change | Edit |
| --- | --- |
| Places, altitudes, seasons, Urdu names, photos | `src/lib/places.ts` |
| WhatsApp number, social links, site address | `src/lib/site.ts` |
| Luqman's story | `src/components/LuqmanStory.tsx` |
| Walk / Drive / Stay a while | `src/components/Days.tsx` |
| Search title, description, share image | `src/app/layout.tsx` |
| Ground colours and scenery at each stop | `src/lib/scenery.ts` |
| Ready-made trip ideas | `ideas` in `src/components/Planner.tsx` |
| Colours and shared styles | `src/app/globals.css` |

### Add or edit a place

Each entry in `src/lib/places.ts` appears on the road and in the planner, in the
order listed. The road redraws itself to fit.

- `seasons` has 12 numbers, January to December: `2` good, `1` possible but cold,
  `0` usually shut by snow. The planner shows these when a month is picked.
- `photo` is optional. Put the file in `public/images` and give its real pixel
  width and height, because photos are never shown larger than that. Aim for
  1600px wide or more.
- A new place also needs an entry with the same `id` in `src/lib/scenery.ts`.
- The last place is always the night scene, and the river runs before the one
  before it.
- The sign in the hero lists the first four places.

## How the page fits together

`src/app/page.tsx` puts the sections in order:

| Component | What it does |
| --- | --- |
| `Navigation` | Sticky top bar, with a full-screen menu on phones |
| `Hero` | Title between two layers of the Passu photo, plus the highway sign |
| `RoadWords` | "GO FURTHER" painted on the tarmac |
| `Places` | The stops, with milestones and "Add to my trip" |
| `Road` | Measures the stops, draws the road through them and drives the car on scroll |
| `SceneryDefs` | Drawings of the trees, dunes, rocks and animals beside the road |
| `Days` | What a trip involves, over the film |
| `LuqmanStory` | About Luqman, with the current time in Skardu |
| `Planner` | Builds the WhatsApp message |
| `Footer` | Social links |

`Trip` holds the chosen places, so the stops and the planner stay in sync.
Nothing is stored or sent by the site itself.

### Hero images

`passu-front.webp` is the top 60% of `passu-cones.jpg` with the blue sky made
transparent, so the clouds and peaks pass in front of the title. If you replace the
photo, make a matching cutout too, and a new `og.jpg` (1200 × 630), the image shown
when the link is shared.

## Built with

Next.js 16, React 19, Tailwind CSS 4 and Motion. Type is Overpass, based on highway
sign lettering, with Noto Nastaliq Urdu for the Urdu names.
