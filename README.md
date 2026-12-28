# Climate Atlas

Explore how a water line crosses terrain near a pin. Compare climate models, nearby US tide gauges and a current air forecast. For noncommercial exploration only. Never use the colors to decide safety, property value or insurance.

![Liberty Island in USGS aerial imagery with a 2100 global scenario](evidence/liberty.png)

## Run

From the repository root, serve only the public directory.

```sh
python3 -m http.server 8040 --bind 127.0.0.1 --directory public
```

Open [the local map](http://127.0.0.1:8040/). Use a current browser with Canvas, DecompressionStream and AbortSignal.any. No build, account, key or paid service is needed. Open the map through HTTP, not a file URL.

1. Enter an address with its city or postcode. Select a match. Check house numbers carefully. Coordinates use latitude first, within ±85° and ±180°. Tap to center, pan by dragging and releasing, or focus the map and use arrows.
2. Switch to US aerial for finer US detail. Satellite coverage varies. Zoom spans 12–18. More zoom does not improve the height grid.
3. Pick baseline, 2050 or 2100. Drag the slider or use arrow keys. Stops 1–5 select emissions pathways. The next stop tests an uncertain 2100 ice outcome. The last tests undated all-land-ice melt. Manual levels and surge are independent inputs. Select baseline to clear surge.
4. Scroll to local signals. Four samples include saved climate grids. Load models to request a fresh comparison for any pin. Air uses a separate current forecast. Neither follows the sea slider. [Methods and sources](METHODS.md) explain the limits.

<img src="evidence/venice.png" width="325" alt="Venice on a phone with a separate water slider">

## Privacy and availability

The app keeps no address log or saved search history. Search text goes directly to [Photon](https://github.com/komoot/photon) on Find. Coordinates skip geocoding. Map tiles disclose areas to EOX or USGS and AWS. Loading models or air sends coordinates rounded to two decimals to Open-Meteo. Data links also contact providers. They receive network metadata and may log requests. Use public samples for sensitive areas.

The initial map is a public landmark. Online imagery, elevation, geocoding and fresh readings need internet access. No bulk use. Free endpoints throttle and may change. A missing image may be a blank tile. Missing elevations stay unknown. Local HTML, assessment tables, station summaries and saved climate comparisons work without those providers.

## Verify

Node 24 and Chrome were used. The browser test makes real requests for public places. The last part simulates outages, so failed requests there are expected.

```sh
node --test tests.mjs
npm install --no-save --no-package-lock playwright-core
node browser.mjs --screenshots --live-grid
```

Omit --live-grid to avoid two decades of fresh climate queries. Omit --screenshots to preserve existing images. Use the normal Chrome sandbox. The isolated flag exists for disposable, externally isolated test hosts only.

## Credits

US aerial screenshot from [USGS The National Map](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer). Venice screenshot overlays terrain on Sentinel-2 cloudless – [https://s2maps.eu](https://s2maps.eu/) by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2020). That composite is [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Terrain from [Mapzen via AWS](https://registry.opendata.aws/terrain-tiles/), ocean outlines from Natural Earth. Climate summaries derived from [Open-Meteo](https://open-meteo.com/en/docs/climate-api) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), EC-Earth consortium and MRI Japan. Air from CAMS Global via Open-Meteo. Station trends from NOAA CO-OPS.
