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
npm run test:walk
MOBILE=1 npm run test:walk
node tests/route.mjs
node tests/capture.mjs 0 1 2 8 10 11 18
```

These commands use disposable Chromium sessions and save local captures under `captures/`. Set `BASE_URL` to a different site root including its trailing slash to run against a deployment. The `?inspect` query exposes camera and renderer diagnostics to the test harness.

- `test:atlas` compares 44 street poses and 44 aerial poses against the handoff viewer. The atlas remains a separate free-passage inspection tool.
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

## Refresh the city map

The playable map uses the handoff’s local metres, with east positive and south positive. The [original map](../public/atlas/data/city.geojson) supplies 2,507 building polygons, streets, paths, green space and tram rails. The original comparison atlas keeps its own geometry. The [supplement](../public/map/infill.json) adds rows `[source ID, inferred type, estimated height in metres or null, open X/Z ring]`. A `vic:` ID is a Vicmap PFI and part index. An `ms:` ID is a one-based line in the pinned Microsoft tile. The separate `heights` table is keyed by original OSM ID.

With the Python environment below, regenerate the supplement before the ground masks:

```sh
.venv/bin/pip install 'shapely>=2,<3'
.venv/bin/python tools/footprints.py .venv/map-cache
.venv/bin/python tools/bake.py
```

The tool caches the source downloads. The Vicmap WFS is live; retain its cached response for an exact rebuild. Original outlines take precedence. The Microsoft layer uses a median translation from 428 overlapping footprints (intersection/union ≥ 0.62), 1.73 m west and 1.39 m south for this snapshot. We accept estimates for unnamed OSM buildings without mapped height or levels only above 0.72 overlap. We exclude additions overlapping existing buildings, buffered streets, paths, railway lines, visible watercourses, pitches and the lake. We do not split merged estimates across existing lots. Residential use, entrances, windows, roof profiles and many heights remain inferred. See [data credits](../NOTICE.md).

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
