# Building the Bendigo walk

The [original handoff brief](../public/atlas/docs/Build.md) describes a larger reconstruction programme. The [release notes](../CHANGELOG.md) describe what the game currently implements.

## Test a release

After `npm ci`, build and serve the same `/WorldBendigo3D/` prefix as Pages:

```sh
npm run build
npm run preview -- --strictPort
```

Leave the preview running. In a second terminal, use Node.js 24 or newer for the browser checks:

```sh
npx playwright install chromium
npm run test:atlas
npm run test:sites
npm run test:station
MOBILE=1 npm run test:station
npm run test:walk
MOBILE=1 npm run test:walk
node tests/route.mjs
node tests/capture.mjs 0 1 2 5 8 10 11 15 16 18 21 25 44 45 46 47
```

These commands use disposable Chromium sessions and save local captures under `captures/`. Set `BASE_URL` to a different site root including its trailing slash to run against a deployment. The `?inspect` query exposes camera and renderer diagnostics to the test harness.

- `test:atlas` compares 44 street poses and 44 aerial poses against the handoff viewer. The atlas remains a separate free-passage inspection tool.
- `test:sites` opens the 48 playable destinations through the map. It checks link targets, projected coordinates, spawn clearance, camera headings and interactions. It picks the former fire station by its outline, then drives the WebAssembly controller across Yi Yuan’s bridge, through the pavilion, up both Ulumbarra stair flights and across the landing, in both directions. Town Hall’s accessible porch is inside its mapped roof outline.
- `test:station` searches for the station and checks the platform barrier with keyboard or touch input. It drives the controller over both bridges, along both ramps, under the modern span and through the ticket hall to Discovery. It then uses the lift prompts and walks across the deck with the normal camera and input loop.
- `test:walk` tests the menu footer, movement speed, a field note, audio loading, a collision, the Town Hall threshold in both directions, a tram ride, weather and reset. The touch run exercises pace switching, steering, discovery and the entrance.
- `route.mjs` feeds the same waypoints to the registered Rust colliders at 30, 60 and 120 simulated display frames per second. The cathedral → fountain → park → Pall Mall → hotel → hall run covers about 1,048 m in 5,118 fixed steps. It also simulates a tram round trip, checking stop order, camera continuity and the exit by the mine. These checks do not measure GPU frame rates.

The first-person start is at local X −14, Z 7.4, eye level 1.67 m above the ground. The desktop captures use 1440 × 860 at device scale 1. The touch checks use a 390 × 844 viewport. Validation used Chromium software WebGL; physical phone and discrete GPU performance are unmeasured.

## Change the controller

With `rustup` and stable Rust, rebuild the checked-in module whenever the controller or `ground.f32` changes:

```sh
rustup target add wasm32-unknown-unknown
npm run test:rust
npm run wasm
npm run build
```

The [Rust source](../app/engine/world.rs) samples the local elevation grid and tests a grounded capsule footprint against segments in 128 m cells. At higher speeds it subdivides each tick to keep individual advances below 11 cm. The [city loader](../app/city.js) and [landmark models](../app/landmarks.js) register the walls. Building outlines, shopfronts, tree placement and doors are approximations. The compass indicates direction, not a verified pedestrian route.

`elevation` gives terrain height, while `floor_height` follows the player's current surface. Walkway strips interpolate height along their centre lines. A player can step onto a strip within 12 cm of their current floor. The lift calls `upper_landing` after arrival to select the deck above the platform. Railings can have a vertical range so a person on the platform passes under the same bridge.

## Refresh the city map

The playable map uses the handoff’s local metres, with east positive and south positive. The [original map](../public/atlas/data/city.geojson) supplies 2,507 building polygons, streets, paths, green space and tram rails. The original comparison atlas keeps its own geometry. The [supplement](../public/map/infill.json) adds rows `[source ID, inferred type, estimated height in metres or null, open X/Z ring]`. A `vic:` ID is a Vicmap PFI and part index. An `ms:` ID is a one-based line in the pinned Microsoft tile. The separate `heights` table is keyed by original OSM ID.

With the Python environment below, regenerate the supplement before the ground masks:

```sh
.venv/bin/pip install 'shapely>=2,<3'
.venv/bin/python tools/footprints.py .venv/map-cache
.venv/bin/python tools/check_map.py .venv/map-cache
.venv/bin/python tools/bake.py
```

The tool caches the source downloads. Retain both Victorian WFS responses for an exact rebuild. Run `python tools/check_map.py` without a cache for an offline check of the shipped outlines, IDs, bounds, mutual intersections and protected corridors. With the cache it also checks all three heritage boundaries and measures each edge fit against the original aligned roof.

The 8,213 outlines consist of the original 2,507, four Vicmap polygons, 5,699 Microsoft estimates and three interpretive plans. Original outlines take priority. The Microsoft layer uses a median translation from 428 overlapping footprints (intersection/union ≥ 0.62), 1.73 m west and 1.39 m south for this snapshot. Microsoft supplies 4,417 estimated heights on additions and 508 on unnamed OSM buildings without mapped height or levels (overlap ≥ 0.72).

We exclude additions overlapping existing buildings, buffered streets, paths, railway lines, visible watercourses, pitches and the lake. A final pass trims small overhangs on rejected aerial roofs. Each fit must retain at least 95% of the source area after rounding, move the centroid at most 35 cm and keep the boundary difference within 75 cm. The 73 accepted IDs are in `fitted`. These are limits on edits to the aerial estimates, not measurements of real-world accuracy. Residential use, entrances, windows, roof profiles and many heights remain inferred. See [data credits](../NOTICE.md).

### Landmark alignment

![Bendigo at the same scale before and after supplementing the atlas outlines](assets/coverage.webp)

- [View Street](../app/view-street.js) uses The Capital’s OSM node `n8079517217` and a 0.818 radian street axis. The `study:` IDs H0119, H1334 and H0793 are Victorian Heritage Register numbers. The three estimated plans sit inside the registered sites. The Capital’s six 10 m columns and 20 m façade follow the [venue description](https://www.bendigoregion.com.au/arts-culture-theatres/space/the-capital). The gallery shows the earlier frontage.
- [Ulumbarra](../app/heritage.js) uses wall `w1075234576`, entrance path `w1075234574` and stairways `w1075234571` and `w1075239017`. The rise is inferred. The Rust ground profile and the treads leave a landing for the crossing footway. The Bridge Hotel uses the mapped block with a short chamfer at the street corner in the game model.
- [Dai Gum San](../app/dai-gum-san.js) places the museum doors at the end of `w622573103` and the garden gate at the break in `w1349121203`. The pavilion follows estimated roof `ms:72005`; only the posts and benches block movement. The planted beds, bridge and pond are interpretive.
- [Bendigo Station](../app/station.js) uses station node `n2345142628`, buildings `w33119552` and `w222244324`, and platform boundaries `w222236409` and `w222236253`. The local track axis is −0.733 radians. The model follows the covered crossing `w203693199` and the newer `w1047596409` with ramps `w1047596406` and `w1047596408`. The modern truss spans 22 m. The platform datum and vertical clearances are estimated. The 3D track pairs use a nominal 1.6 m gauge within about 245 m of the station, excluding the two abandoned lines.
- [Railway Place](../app/railway-place.js) uses 11 mapped bus platforms. Three parked coaches face along their incoming service lanes. The route from the ticket corridor `w1200707898` crosses `w1020218517` and `w1020218515` to the former goods shed `w563005828`. Its double gables and entrance face the Marketplace end of the plan. Discovery is an exterior model. The added destinations follow the handoff and View Street entries to preserve saved indices.
- **Map → Buildings** paints the source outlines in local metres. Selecting a footprint shows the source ID and data attached to it. The area is the projected plan area. A mapped level count or estimated height can differ from the visible roofline of a custom model. The map draws visible stream and canal sections, ponds, Lake Weeroona’s islands and the railway in addition to the tramway. Street-scale views use vector paths; the minimap reuses a cached image.

## Rebuild the art

The runtime reads [local art](../public/art/) and [audio](../public/sound/). To regenerate the ground masks, foliage and stereo loops use Python 3.12, NumPy, SciPy, Pillow, OpenCV and FFmpeg:

```sh
python3 -m venv .venv
.venv/bin/pip install numpy scipy pillow opencv-python-headless
.venv/bin/python tools/bake.py
.venv/bin/python tools/foliage.py
.venv/bin/python tools/ambience.py
```

`tools/bake.py` also accepts a handoff materials directory and a Poly Haven HDR path as its first and second arguments. The procedural originals can be recreated with `public/atlas/src/materials.py` after making its `public/atlas/materials/` output directory. The sky source is `kloofendal_48d_partly_cloudy_puresky_2k.hdr`. See [credits](../NOTICE.md).

The [Pages workflow](../.github/workflows/pages.yml) builds the site on pushes to `main` and writes the deployed SHA to `revision.txt`. The game menu and build-time atlas footer use the version in `package.json`. Update that version and the lockfile together, record changes in `CHANGELOG.md`, and check the published footer and revision after a release.
