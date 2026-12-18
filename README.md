# ![World Bendigo 3D — a heritage tram passes the Pall Mall clock tower](docs/assets/hero.svg)

[![Play on GitHub Pages][play-badge]][play] [![Pages workflow status][deploy-badge]][workflow] [![Latest release][release-badge]][releases]

[play]: https://dmoliveira.github.io/WorldBendigo3D/
[play-badge]: https://img.shields.io/badge/play-GitHub%20Pages-f8cd80?style=flat-square&labelColor=123337
[workflow]: https://github.com/dmoliveira/WorldBendigo3D/actions/workflows/pages.yml
[deploy-badge]: https://img.shields.io/github/actions/workflow/status/dmoliveira/WorldBendigo3D/pages.yml?branch=main&style=flat-square&label=deploy&labelColor=123337
[releases]: https://github.com/dmoliveira/WorldBendigo3D/releases
[release-badge]: https://img.shields.io/github/v/release/dmoliveira/WorldBendigo3D?style=flat-square&label=release&labelColor=123337&color=95d8bc

**[▶ Walk through Bendigo][play]** in your browser. Follow the tram wires along Pall Mall, listen to the water at Alexandra Fountain and find eight stories in the streets of central Victoria.

![First-person view of Alexandra Fountain at Charing Cross with a red and cream tram, compass and street map](docs/assets/charing-cross.webp)

## 🧭 Your first walk

Press **E** at the fountain to collect your first field note. Choose **Guide to Sacred Heart Cathedral** to put a gold marker on the compass. The journal saves each discovery in this browser.

For a ride instead, open **M**, choose **Stop 2: Charing Cross** and select **Travel here**. If the tram hasn’t arrived, press **E** to call it. Press **E** when you see **Board tram**. Look out the side as you pass the Shamrock, then press **E** to step off.

The map covers **8,137 building footprints**. Drag to pan, use **+ / −** to zoom, or choose **All sites** to see the route from Central Deborah to Joss House. Pick a pin and follow its **OpenStreetMap** link to compare the location with the real map.

| Sacred Heart Cathedral | Shamrock Hotel |
| --- | --- |
| ![Sandstone cathedral and spires above the hill](docs/assets/cathedral.webp) | ![The Shamrock’s verandahs overlooking the tracks](docs/assets/shamrock.webp) |
| **Rosalind Park** | **Field journal** |
| ![The park monument and clock tower beyond the trees](docs/assets/park.webp) | ![A collected note with the fountain still in view](docs/assets/field-note.webp) |

## 🎮 Controls

| Action | Keyboard & mouse |
| --- | --- |
| Walk / run / sprint | **WASD** / hold **Shift** / hold **Space** |
| Look around | Drag or use **← ↑ ↓ →** |
| Capture / release mouse | Double-click / **Esc** |
| Read a note, use the Town Hall doors or ride | **E** |
| Map / journal | **M** / **J** |
| Time & weather / mute | **T** / **V** |
| Settings / fullscreen / return to fountain | **H** / **F** / **R** |

On a phone, use the left stick to move, swipe the scene to look, and tap **Walk** to change pace. Tap the map to visit any of 44 places. Sound starts with your first interaction. Adjust the volume in settings.

With a standard gamepad, use the left stick to move, the right stick to look, the left and right triggers to run and sprint, and the bottom face button to interact.

**H → Movement speed** changes the pace from 1× to 3×. The default 2× covers 3.1 m/s walking, 7.4 running and 12.8 sprinting. Try **Lightweight graphics** on slower devices.

## 🚀 Run locally

Use Git, Node.js 22.12 or newer, npm and a browser with WebGL 2. The compiled Rust module is included.

```sh
git clone https://github.com/dmoliveira/WorldBendigo3D.git
cd WorldBendigo3D
npm ci
npm run dev
```

Open the URL Vite prints, normally [localhost:5173/WorldBendigo3D/](http://localhost:5173/WorldBendigo3D/). You should see the fountain and a **Discover Alexandra Fountain** prompt. Use the local server so the browser can load the modules and terrain.

## 🛠️ Inside the model

Three.js renders the streets, sky, moving water and shadows. A Rust controller runs at 60 simulation steps per second in WebAssembly. The [lighting bake](tools/bake.py) traces sky visibility against building heights. Everything runs in the browser on GitHub Pages.

The city is an interpretation of Bendigo on Dja Dja Wurrung Country. Landmark dimensions come from mixed-date sources. Most buildings use simplified façades. The Town Hall interior, tram timing and optional lake swimming are fictionalised. For the original map and aerial views, open the [field atlas](https://dmoliveira.github.io/WorldBendigo3D/atlas/).

[Release notes](CHANGELOG.md) · [Build and test guide](docs/development.md) · [Evidence register](public/atlas/docs/Evidence.md) · [Sources and licences](NOTICE.md)

Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Additional buildings: Vicmap © State of Victoria and Microsoft Global ML Building Footprints. Terrain © Commonwealth of Australia (Geoscience Australia) 2017, USGS / Mapzen.

Made by Diego Marinho.
