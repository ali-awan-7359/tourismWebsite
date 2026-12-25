# Karakoram Trails by Luqman

Website for Karakoram Trails, which runs trips through northern Pakistan from Skardu.
Scrolling drives a Prado up the Karakoram Highway in 3D from Raikot Bridge. Near Jaglot
the road forks and the car waits while the visitor chooses: north through Hunza to
Khunjerab Pass, or east through Skardu, Deosai and Shigar to a second fork, for Khaplu or
Kharmang.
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
| Places, altitudes, seasons, Urdu names, photos, words on the fork signs | `src/lib/places.ts` |
| Smaller places in "Around Skardu" | `src/lib/nearby.ts` |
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

- `leg` is the stretch of road the place is on: `start` (before the first fork),
  `north`, `south` (Jaglot to Shigar), `khaplu` or `kharmang`.
- `landmark` marks somewhere passed on the way, such as Skardu airport. It gets a stop
  but can't be added to a trip.
- `seasons` has 12 numbers, January to December: `2` good, `1` possible but cold,
  `0` usually shut by snow. The planner shows these when a month is picked.
- `photo` is optional. Put the file in `public/images` and give its real pixel
  width and height. The stop cards crop it to 3:2, so keep the subject near the
  middle. Aim for 1600px wide or more. On phones it shows after "Tell me more".
- Keep `description` to a sentence or two: on phones it is most of what the card shows.
- A new place, or a new order, also needs work in the 3D drive: its look in `kinds` and
  its position in `routes` (both in `src/drive/land.ts`), a camera view in `shots` in
  `src/drive/view.ts`, and the hours in `src/drive/light.ts` checked. For the flat
  map, add it to `src/lib/scenery.ts`.
- On the flat map the last place is always the night scene, and the river runs
  before the one before it.

## How the page fits together

`src/app/page.tsx` puts the sections in order:

| Component | What it does |
| --- | --- |
| `Navigation` | Sticky top bar, with a full-screen menu on phones |
| `Hero` | Title between the sky and the peaks of a 3D scene, plus the highway sign |
| `Journey` | Chooses the 3D drive, or the flat map below |
| `DriveScene` | The 3D drive: turns scrolling into a position on the road, and holds the stop cards, the forks and the last shot |
| `Fork` | The sign at a fork, with a button for each road |
| `RoadWords`, `Places`, `Road` | The flat map, for browsers without WebGL 2 or with reduced motion on |
| `SceneryDefs` | Drawings used on the flat map |
| `Days` | "Photographs only get you so far" and what a trip involves: over the last shot of the 3D drive, or with a photo under the flat map |
| `Around` | "Around Skardu": boards of smaller places that can be added to a trip but aren't on the drive |
| `LuqmanStory` | About Luqman, with the current time in Skardu |
| `Planner` | Builds the WhatsApp message |
| `Footer` | Social links, drawn as number plates |

`Trip` holds the chosen places and the road taken at each fork, so the stops, menu and
planner stay in sync. A link to a stop on the other road switches to that road first.
Nothing is stored or sent by the site itself.

### The forks

The car stops at the first fork until a road is chosen. Without a choice, scrolling
carries on to Luqman and the planner; the rest of the drive stays hidden. The button at
the end of the drive goes back to the fork to try the other road.

There are three complete worlds, `north`, `khaplu` and `kharmang`. They match up to the
fork where they part and for about 500 m past it: both roads, the land, plants and peaks
are laid out from the middle of the junction, not from the road you are on. A ridge with
a gap for each road hides the rest. Keep it that way when changing anything near a fork,
or the picture will jump when a sign is clicked.

The road most likely to be picked next is built ahead of time, a few milliseconds in each
frame (`buildWorld` is a generator for this reason), so there is no pause when it is
chosen. The flat map doesn't wait: it shows the road to Khunjerab, and the signs switch it.

### The 3D drive

Everything is generated in code with three.js; there are no model or video files. The
code is requested as soon as the page starts, and the graphics are prepared before most
visitors reach them. Until then the hero picture stands in, blurred, with a "Loading the
road…" sign. The drive draws only while on screen, and lowers its resolution if frames
arrive late.

After the last stop the car drives on while the camera climbs and the
light turns from sunrise to morning. That shot is the last few entries in `view.ts` and
`light.ts`, and its length on the page is the height of `.drive-finale` in
`globals.css`.

### The drive on phones

Below 768px wide the drive changes to keep the view clear:

- Stop cards and signs are see-through. How solid they are is set in `globals.css`, by the
  `background` of `.stop-card` and `.drive .sign` under "On phones the cards are clear".
- Cards start small. The photo, best months and what to see open with "Tell me more".
- The car reaches each stop while its card is low on the screen, and the picture moves up
  so the car stays above it. The `352` (22rem) in `DriveScene.tsx` and the `27rem` in
  `.stop` (22rem plus the 5rem top bar allowance) set that height, so change them together.

The 3D view and the hero are sized with `lvh`, the height of the screen once the address
bar has slid away. With `svh` a bare strip shows at the bottom. The two must use the same
unit, or the hero no longer lines up with the live scene.

### When the 3D doesn't work

If the browser takes the graphics context away, the scene is rebuilt. After three
losses, or if the 3D cannot start at all, the page switches to the flat map.

If the 3D does not appear on someone's phone, have them open the site with
`?check` on the end. A panel shows how far it got and any error.

To see the flat map, turn on "reduce motion" in your system settings, or in Chrome
DevTools under Rendering, "Emulate CSS media feature prefers-reduced-motion".

### Mountains, rivers and code

The big mountains are real. `scripts/peaks.mjs` reads public elevation data
([Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)) and writes `peaks.ts`:
Nanga Parbat for Fairy Meadows, Haramosh and Rakaposhi at Jaglot, Rakaposhi and Ultar
for Hunza, the Passu Cones, Nanga Parbat again
across Deosai, the range above Shigar, Masherbrum for Khaplu, and the ranges around the other
stops. `peaks()` in `world.ts` sets where each one stands, its size and its colours.
Heights are stretched two to three times so they feel as big as they do in person. To
add a mountain, give the script its position and the direction you look, then run
`node scripts/peaks.mjs`.

The rivers beside the road follow the real ones too: `stream` in `land.ts` has the
Indus, the Hunza River and the Shyok. Chunda, Deosai and Shigar are really side trips from
the Skardu road; the drive puts them one after another so none is missed. `openings` lowers the valley side where a mountain
should show behind it.

Distances in the code run towards negative `z`: the drive starts near 26,
and each road's length follows from its last stop (`END` and `FINISH` in `land.ts`). The land is
an impression of each place, not a survey.

| File in `src/drive` | What it does |
| --- | --- |
| `land.ts` | The three routes, and the shape of the road, valley, dunes, terraces and river |
| `air.ts` | Sky colours, and how far land fades into them |
| `light.ts` | Sky, sun and haze, from morning through night to the next morning |
| `view.ts` | Camera position along the road |
| `world.ts` | Terrain, plants, animals, peaks, bridge, buildings and signs |
| `peaks.ts` | Mountain shapes, written by `scripts/peaks.mjs` |
| `car.ts` | The Prado |
| `index.ts` | Rendering, movement, weather |

### Hero images

The hero is a still of the first view of the drive, with Nanga Parbat ahead, saved as two
square layers so it appears at once: `opening-sky.webp` and `opening-front.webp` (peaks,
road and car, with a transparent sky). The title sits between the two.

On the way into the 3D drive the hero stays still and fades over the live scene, which
starts on exactly the same view, so only the words are seen to go. Nothing moves until the
picture has gone. If the land, light, car or lettering near the start changes, or
`heroEye`, `heroLook` and `heroFov` in `src/drive/index.ts` do, both layers have to be
rendered again from that camera, or the change shows as a double picture. Clouds are left
out of the first view for the same reason.

`opening-front.webp` is also behind the phone menu and the "Loading the road…" sign.

`passu-cones.jpg` is the photo on the Passu stop and under the flat map. `share.jpg`
(1200 × 630) is the image shown when the link is shared, made from the two hero layers
with the title between them. Apps keep a copy of it, so give a new version a new file name
and change it in `src/app/layout.tsx`.

## Built with

Next.js 16, React 19, Tailwind CSS 4, Motion and three.js (pinned to an exact version,
as its releases often change behaviour). Type is Overpass, based on highway sign
lettering, with Noto Nastaliq Urdu for the Urdu names.
