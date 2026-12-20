# The Journey of Uttam Gohil: 3D portfolio

A small open world on a **real 3D map of India**. You fly a red-and-black armoured flight-suit character (an original design) from city to city. Each place tells one chapter of Uttam's education, work and projects.

## The experience

- **Home screen.** A slow aerial orbit over the Gujarat coast, with the intro, key numbers and three ways in:
  - **Start the journey**: a guided tour.
  - **Fly around freely**.
  - **Quick résumé view**.
- **Real map.** India is drawn from official boundaries (datameet, aligned with the Survey of India), with state borders, painted terrain and rivers. Places sit at their real latitude and longitude. The map is compressed so each flight takes a few seconds.
- **Places, each with its own building.** Every place is named after its city, with the institution or company underneath (for example "Rajkot · Gujarat Technological University").

  | Place | Building | What it covers |
  | --- | --- | --- |
  | Una | Shri Swaminarayan School: two storeys, verandah, terracotta roof | SSC |
  | Junagadh | Sorath International School, with Girnar and its temple steps behind | HSC |
  | Rajkot | GEC Rajkot: red-brick arcade, clock tower and wings, plus the Creative Infoway office | B.E., tech team, internship |
  | Ahmedabad | SilverTouch glass tower and the trainee annex, with a pods deck that scales like an HPA | Current role and side project |
  | Mumbai | INS Angre: naval HQ, quay and frigate | Indian Navy internal project (.NET Core MVC, Web APIs, PostgreSQL, Docker, Kubernetes) |
  | Delhi (Noida · NCR) | A remote-work studio with a laptop at the window and pulsing Wi-Fi arcs, among India Gate, Qutub Minar and the Lotus Temple. It is on the map like every city, but not a stop on the trip, because the internship was remote. | Dehix remote internship |

- **Travel like a game.**
  - Lift-off plays a movie-style 360° orbit around the character, with letterbox bars.
  - The climb passes through clouds into a zoomed-out map view, then the character descends through clouds into the next city. ⏭ Skip ride jumps straight there.
- **Cities render in as you arrive.** Only the city you're in is drawn, so the map stays light. Its buildings rise out of the ground as you approach.
  - Each stop is a round city with a glowing border ring. Entering the circle anywhere, on foot or in the air, counts as arriving and opens the card; you don't need to hit the landing pad.
  - Inside the ring is a compact town: radial streets and a ring road, houses and apartment blocks with rooftop water tanks, street lights, and a belt of trees around the edge.
  - Real landmarks: Mahabat Maqbara (Junagadh), the Sabarmati riverfront with the kite-roofed Atal Bridge (Ahmedabad), the Gateway of India next to INS Angre (Mumbai), and the GEC Rajkot central library with a green sign for the Mavdi–Kankot road, plus India Gate, Qutub Minar and the Lotus Temple (Delhi).
  - Ahmedabad's startup and tech community sits around the work campus: **iHub Gujarat**, an **eChai** meetup pavilion and a **tech meetup** stage. Each has its own small tag and opens a short note when clicked; they are listed in `communitySpots` in `src/data/resume.ts`.
- **Journey bar.** A small bar centred at the top: previous · you are here · next stop. Tap previous or next to fly there.
- **Arrival card.** When you arrive, a large card opens with Next and Back buttons. It walks through the intro, each role and the toolbox, then suggests where to fly next. Technologies and numbers are highlighted in bold colour, and the toolbox shows each skill with its logo.
- **Auto-landing.** Release every control while flying and the character glides down and lands by itself.
- **Getting around:**
  - Click a destination in the dock or a floating place tag to fly there on autopilot.
  - **⏭ Skip ride** jumps straight to the destination.
  - Or fly yourself.
- **Real time:**
  - Day and night follow the live sun over Ahmedabad, shown with an IST clock.
  - Windows light up at night.
  - A live GitHub activity chip.
  - Optional live visitors (see below).
- **Section panels.** A rail on the left opens Experience, Projects, Skills or Education in a large panel. Skills and Education show tech logos (from [Simple Icons](https://simpleicons.org), CC0) instead of place chips; a ✈ button flies to where each was used or studied.
- **Map tools, like Google Maps:**
  - A search box for places, roles, skills and sections.
  - A compass with north-up (N).
  - **2D journey map (M or the 2D button):** a north-up view of India with every place as a pin. Tap a pin to fly there; moving, or Back to 3D, returns to the character.
  - A button to recenter on the character (L).
  - Live coordinates and a scale bar.
  - Click the minimap to fly somewhere.
  - Ground labels for states, seas and towns that fade in with zoom.
  - The remaining distance shown while flying.
- **Controls guide.** Always visible at the bottom of the screen.
- **Recruiter mode.** A fast 2D résumé.
- **Phones.** The card and panels open as a bottom sheet, the on-screen controls hide while a sheet is open, and pinch zooms the map. Layout respects notches and safe areas.

## Controls

| | Desktop | Touch |
| --- | --- | --- |
| Move forward / back | W / S, ↑ / ↓ | ▲ / ▼ |
| Turn (camera follows from behind) | A / D, ← / → | ◀ / ▶ |
| Up / down | Space or E / Q or C (let go of everything to land) | ⤒ / ⤓ |
| Boost | Shift | ⚡ |
| Look | Drag | Drag with one finger |
| Zoom | Scroll wheel, + / − | Pinch |
| North up / 2D-3D / recenter | N / M / L | Buttons under the minimap |

## Live visitors (optional)

This uses Supabase Realtime presence and needs no tables.

1. Copy `.env.example` to `.env`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. On Netlify, add the same values as environment variables.

Other visitors then appear as glowing orbs, and the HUD shows how many are online. Without the keys the feature stays off.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run typecheck
```

Append `?quality=low` or `?quality=high` to force a graphics level. You can also switch it under ⚙ in the HUD.

## Edit the content

All text and numbers live in [`src/data/resume.ts`](src/data/resume.ts): `stops` (the trip), `remote` (Delhi · Dehix, on the map but off the route), `communitySpots` (Ahmedabad community), highlights, entries and skills.

To regenerate the map data: `node scripts/build-geo.mjs <folder with india-composite.geojson + Admin2 shapefile from github.com/datameet/maps>`.

## Deploy (Netlify)

`netlify.toml` is included, so Netlify runs `npm run build` and publishes `dist/`.

## Code map

| Path | What it does |
| --- | --- |
| `src/geo.ts` | Projection, place positions, layout angles, flight curves, terrain height, colliders |
| `src/store.ts`, `src/actions.ts` | UI state, plus per-frame hero, camera and flight state; flyTo, skip and arrive |
| `src/world/Hero.tsx`, `Armor.tsx` | Flight-suit model, keyboard and gesture input, flight controller, third-person camera (shifts aside for open panels) |
| `src/world/MapLabels.tsx` | Ground labels for states, seas and towns |
| `src/world/City.tsx` | City level of detail (rise-in), procedural towns, real landmarks |
| `src/world/Places.tsx`, `kit.tsx` | Buildings for every place and the shared architecture kit (windows, roofs, signs, trees) |
| `src/world/Terrain.tsx`, `Ambient.tsx`, `Lighting.tsx` | Map, mountains, ocean, clouds, birds, real-time sun |
| `src/world/Markers.tsx` | Light beams, landing pads, place tags, route lines |
| `src/ui/` | Home, HUD (search, dock, pad, zoom, minimap and map tools, guide), arrival card, section panels, place tags, recruiter mode |
| `src/data/derived.ts` | Timeline, projects and skill-to-place index shared by the panels, search and résumé |

## Type

Plus Jakarta Sans for the interface and Bricolage Grotesque for headings, place names and painted signs. Both are self-hosted through Fontsource, so no font CDN is needed.

## Art direction

A calm, "painted diorama" look that stays fast:

- **One warm palette.** Lime-washed plaster, sandstone and terracotta buildings; sage land; teal water; muted greens. No primary colours except where a landmark calls for them.
- **Light.** A warm afternoon sun by default (Settings still offers dawn, sunset, night and live). Soft shadows follow the character. A painted gradient sky with a warm, hazy horizon matches the fog.
- **Contact shading.** One shader tweak (`src/world/stylize.ts`) darkens every wall where it meets the ground and lightens tall buildings towards the top. It works like baked ambient occlusion and needs no extra pass.
- **Post (high quality only).** N8AO ambient occlusion at half resolution, SMAA, gentle bloom and vignette, and Neutral tone mapping so colours stay true.
- **Shapes.** Round, smooth tree crowns, flattened clouds, and light shafts that fade with height.
- **Reflections.** A small studio environment map, so glass and metal reflect instead of going black.

## Map notes

- The map uses 160 world units per degree. Buildings are game-sized, so cities sit well apart.
- The simplified coastline cuts through Mumbai at this scale. The INS Angre stop is therefore placed at the nearest solid land (72.89°E, 19.07°N, about 15 km from the real site).
