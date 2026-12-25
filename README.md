# Karakoram Trails by Luqman

Website for Karakoram Trails, which runs trips through northern Pakistan from Skardu.
Scrolling drives a Prado up the Karakoram Highway in 3D, through five stops, from
morning in Skardu to a snowy night at Khunjerab Pass, then on into sunrise beyond it.
The page ends in a trip planner that writes a WhatsApp message to Luqman.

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

To try it on a phone, run `npm run dev` and open the "Network" address it prints, with
the phone on the same Wi-Fi. `next.config.ts` allows this computer's own addresses, read
when the server starts, so restart it if you change network.

The build downloads the fonts from Google, so it needs an internet connection.

## Change the content

| To change | Edit |
| --- | --- |
| Places, altitudes, seasons, Urdu names, photos | `src/lib/places.ts` |
| WhatsApp number, social links, site address | `src/lib/site.ts` |
| Luqman's story | `src/components/LuqmanStory.tsx` |
| Walk / Drive / Stay a while | `src/components/Days.tsx` |
| Search title, description, share image | `src/app/layout.tsx` |
| Land, trees, buildings and time of day in the 3D drive | `src/drive/` |
| Scenery on the flat map used without 3D | `src/lib/scenery.ts` |
| Ready-made trip ideas | `ideas` in `src/components/Planner.tsx` |
| Colours and shared styles | `src/app/globals.css` |

### Add or edit a place

Each entry in `src/lib/places.ts` appears on the road, in the phone menu and in the
planner, in the order listed. Editing the text of a place needs no other change.

- `seasons` has 12 numbers, January to December: `2` good, `1` possible but cold,
  `0` usually shut by snow. The planner shows these when a month is picked.
- `photo` is optional. Put the file in `public/images` and give its real pixel
  width and height. The stop cards crop it to 3:2, so keep the subject near the
  middle. Aim for 1600px wide or more.
- A new place, or a new order, also needs work in the 3D drive: an entry with the
  same `id` in `biomes` (`src/drive/land.ts`), a camera view in
  `src/drive/view.ts`, and the hours in `src/drive/light.ts` checked. For the flat
  map, add it to `src/lib/scenery.ts`.
- On the flat map the last place is always the night scene, and the river runs
  before the one before it.
- The sign in the hero lists the first four places.

## How the page fits together

`src/app/page.tsx` puts the sections in order:

| Component | What it does |
| --- | --- |
| `Navigation` | Sticky top bar, with a full-screen menu on phones |
| `Hero` | Title between the sky and the peaks of a 3D scene, plus the highway sign |
| `Journey` | Chooses the 3D drive, or the flat map below |
| `DriveScene` | The 3D drive: turns scrolling into a position on the road, and holds the stop cards and the last shot |
| `RoadWords`, `Places`, `Road` | The flat map, for browsers without WebGL 2 or with reduced motion on |
| `SceneryDefs` | Drawings used on the flat map |
| `Days` | "Photographs only get you so far" and what a trip involves: over the last shot of the 3D drive, or with a photo under the flat map |
| `LuqmanStory` | About Luqman, with the current time in Skardu |
| `Planner` | Builds the WhatsApp message |
| `Footer` | Social links, drawn as number plates |

`Trip` holds the chosen places, so the stops and the planner stay in sync.
Nothing is stored or sent by the site itself.

### The 3D drive

Everything is generated in code with three.js; there are no model or video files. The
code is requested as soon as the page starts, and the graphics are prepared before most
visitors reach them. Until then the hero picture stands in, blurred, with a "Loading the
road…" sign. The drive draws only while on screen, and lowers its resolution if frames
arrive late.

After the last stop the car drives on past the pass while the camera climbs and the
light turns from sunrise to morning. That shot is the last few entries in `view.ts` and
`light.ts`, and its length on the page is the height of `.drive-finale` in
`globals.css`.

If the browser takes the graphics context away, the scene is rebuilt. After three
losses, or if the 3D cannot start at all, the page switches to the flat map.

If the 3D does not appear on someone's phone, have them open the site with
`?check` on the end. A panel shows how far it got and any error.

To see the flat map, turn on "reduce motion" in your system settings, or in Chrome
DevTools under Rendering, "Emulate CSS media feature prefers-reduced-motion".

Distances in the code run towards negative `z`: the drive starts near 26,
passes the last stop at -1360 and finishes at -1720 (`FINISH` in `land.ts`). The land is
an impression of each place, not a survey.

| File in `src/drive` | What it does |
| --- | --- |
| `land.ts` | Shape of the road, valley, dunes, terraces and river |
| `light.ts` | Sky, sun and haze, from morning through night to the next morning |
| `view.ts` | Camera position along the road |
| `world.ts` | Terrain, plants, animals, peaks, bridge and buildings |
| `car.ts` | The Prado |
| `index.ts` | Rendering, movement, weather |

### Hero images

The hero is a still from the 3D world, saved as three square layers so it appears at
once: `hero-sky.webp`, `hero-clouds.webp` (drifts slowly) and `hero-front.webp` (peaks,
road and car, with a transparent sky). The title sits between the clouds and the front.
Replacements must be square and line up with each other. `hero-front.webp` is also
behind the phone menu and the "Loading the road…" sign.

`passu-cones.jpg` is the photo on the Passu stop and under the flat map. `og.jpg`
(1200 × 630) is the image shown when the link is shared.

## Built with

Next.js 16, React 19, Tailwind CSS 4, Motion and three.js (pinned to an exact version,
as its releases often change behaviour). Type is Overpass, based on highway sign
lettering, with Noto Nastaliq Urdu for the Urdu names.
