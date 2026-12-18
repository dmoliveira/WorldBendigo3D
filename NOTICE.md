# World Bendigo 3D · sources and reuse

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The [derived database](public/atlas/data/) includes `city.geojson`, `sites.json` and `walks.geojson`. The renderer, cartography and [coverage bake](tools/bake.py) use these features. Retain credit when sharing maps or screenshots.
- Terrain © Commonwealth of Australia (Geoscience Australia) 2017, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); USGS, Mapzen via AWS Terrain Tiles. The local grid was smoothed and rebased; game code grades the plaza and hall approach. See the [handoff notices and full source terms](public/atlas/NOTICE.md).
- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), Poly Haven, [CC0](https://polyhaven.com/license). Reduced to an HDR lighting probe and a tone-mapped WebP sky in `tools/bake.py`.
- The handoff’s procedural material maps were resized and encoded as WebP. Leaf cutouts are generated in [tools/foliage.py](tools/foliage.py). The [photo catalogue](public/atlas/refs/photos.json) and [evidence register](public/atlas/docs/Evidence.md) describe the original research package; the public reference page links to the originals. No archive photographs, plates or scans are used as game textures or distributed here.
- The [stereo ambience](tools/ambience.py) and [live effects](app/sound.js) are original synthesised sounds. The [banner](docs/assets/hero.svg) is an original illustration; the other README images are in-game captures.
- Three.js 0.180.0 [MIT](public/atlas/src/vendor/LICENSE). Lucide icons, DM Sans and Source Serif 4 are bundled locally. See [third-party licences](public/licenses/).

This is an interpretive model on Dja Dja Wurrung Country. Locations and dimensions have mixed dates and uncertainties. No blanket licence overrides individual asset or database terms.
