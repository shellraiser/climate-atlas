# Climate Atlas

[Open Climate Atlas](https://climate-atlas-6cp.pages.dev/)

Spin Earth, pick a pin and see where higher seas could reach low ground.
Compare regional hazards, rank cities or check a place against your
own limits for heat, cold, rain and dry spells.

**For noncommercial exploration only.** The map cannot predict flood
depth or risk at a property. Never use it to decide safety, evacuation,
insurance or property value.

![Globe beside Where to move with Japan selected and 66 sampled places](evidence/country.png)

*Where to move · The country filter changes the ranking pool.
The globe shows the intermediate 2100 sea scenario, +0.56 m relative
to the 1995–2014 global mean. Local change can differ.*

## From Earth to a pin

1. Drag to spin. Tap to pick a place. With a keyboard, use the arrow
   keys on the map and press Enter to select the center. **Home**
   returns to Earth and keeps your pin and sea level.
2. For a public example, focus the search box and choose **Liberty
   Island**. Or enter a landmark or coordinates, latitude first,
   and select **Find**. Check the match.
3. Pinch, scroll or use + and −. At zoom 6 the globe gives way to
   map tiles. Use **US aerial** for US detail. Above zoom 13,
   zooming in adds no new height data.
4. Move **Sea** or the slider in pin details. Choose 2050 or 2100
   for the first five emissions scenarios. Later stops include
   uncertain ice loss and long-term ranges. **What if** compares a
   height with an IPCC range over 2,000 years. It gives no arrival
   date. **All land ice** is a separate, undated test.
5. Use **Manual level** for finer steps. **Storm surge** adds to the
   pin reading only. **Baseline** clears surge. **Restore** brings
   back the sea level. Toggle **Shade** to see the land underneath.

<img src="evidence/earth-phone.png" width="300" alt="Phone globe at zoom 0 with the sea slider at +0.56 m and Shade enabled">

## Read the colors

| With Shade on | What the map shows |
| --- | --- |
| Pink | Newly reached coasts on a coarse grid, about 9 km |
| Blue | A low path to the ocean, including existing sea |
| Amber | Low ground with no confirmed path |
| Gray | Missing heights |

Terrain starts at zoom 8. A visible pin gets a reading from zoom 12
where heights are available. Ground and sea heights use different
reference points. The map can miss barriers, drainage and distant
paths. Even unshaded land can flood.

**Local signals** compares 2000–09 with 2040–49 under high emissions.
Liberty Island, Denver Capitol, Badwater Basin and Venice include saved
comparisons. **Load local models** requests fresh data. **Check air now**
gets a forecast. Nearby US tide gauges show past change. None of
these follow the slider. See [methods, dates and sources](METHODS.md).

## Regional hazards

Open **Hazards** and drag the globe under the white ring. Pick a pin
to hold the location. Compare the baseline with a weaker Atlantic
Meridional Overturning Circulation (AMOC) and a hypothetical collapse.
The arrows show how heat moves north. These comparisons give no collapse
date, odds or local adjustment to sea levels, scores or city ranks.

![North Atlantic hazard cards showing two major storm tracks and gaps in regional evidence](evidence/hazards.png)

*Two distinct major storm tracks crossed this 5° box in 1981–2020.
Unknown means evidence is missing.*

## Where to move

Choose a country or **All countries**. The default is the United States
of America (281 places). The [place guide](PLACES.md) covers 3,088
sampled places across 180 country or territory labels. Each point uses
World Bank CMIP6 projections for 2040–59 under SSP2-4.5.

Set priorities for five measures. The two heat counts overlap.
Lower weighted exposure ranks first. Only places with complete
selected measures enter the pool. A single eligible place has no rank.
Name and evidence filters keep the ranks. Compare across borders or
open a row to inspect its values. Floods, fire, wind and sea rise
are outside the score.

### Home climate fit

Choose **Philadelphia, PA** for the saved City Hall example. The first
scored search or map pin becomes home for this tab. You can replace
or clear it. Edit limits and weights to see the next 5, 10, 15 and
20 years. Each date represents a decade of model results. The windows
overlap and stop at 2049.

![Philadelphia City Hall with US aerial imagery, a 32.5 baseline and four climate fit scores](evidence/fit.png)

*28 December 2026 · The City Hall example uses two Open-Meteo models
near RCP8.5. The baseline covers 2016–25. The four dates run from
2031 to 2046. Higher scores mean more weighted checks passed.
The prompts use example limits. Check local hazards and costs separately.*

## Run locally

From the repository root, serve only the app with Python 3.

```sh
python3 -m http.server 8040 --bind 127.0.0.1 --directory public
```

Open `http://127.0.0.1:8040/` in a current browser with Canvas,
DecompressionStream and AbortSignal.any. No build, account or key is needed.

### Privacy and availability

The app saves no address history. **Find** sends text to
[Photon](https://github.com/komoot/photon). Coordinates skip that lookup.
Viewing tiles shares the area with EOX or USGS and AWS. Model and air
requests send coordinates rounded to two decimals to Open-Meteo.
**Allow auto-load** sends this and later rounded pins to Open-Meteo
until stopped or reloaded. Providers may log requests, including visits to source links.
Use a public landmark for sensitive areas.

The globe, city data, regional evidence and City Hall sample are bundled.
Map tiles, terrain heights, text search and fresh readings need internet.
Free services can throttle requests. Avoid bulk use. Missing tiles can
leave gaps. Saved climate samples and station summaries remain local.

## Test and publish

Use Node 24.22.3 from the repository root.

```sh
npm ci --ignore-scripts
./node_modules/.bin/playwright install chromium --no-shell
npm test
```

The [GitHub Actions workflow](.github/workflows/pages.yml) runs static
checks and unit tests. It also tests the browser at 1280 and 320 pixels.
Those tests intercept requests, so they cannot check live providers.

Pull requests run tests only. A merge into `main` runs them again.
After [Cloudflare Pages setup](PAGES.md), a passing push to `main`
can publish only `public/` through Direct Upload. Missing setup fails
the publish job. Leave Git disconnected. If the dashboard needs a first
upload, use a separate folder with only a public “Coming soon” `index.html`.
Leave all app uploads to GitHub Actions.

## Credits and reuse

- US aerial views use [USGS The National Map](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer).
  Terrain comes from [Mapzen via AWS](https://registry.opendata.aws/terrain-tiles/).
  Ocean outlines and place points come from [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/).
- The satellite layer uses Sentinel-2 cloudless –
  [https://s2maps.eu](https://s2maps.eu/) by EOX IT Services GmbH
  (Contains modified Copernicus Sentinel data 2020).
  [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
  Search data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Climate summaries and fit use [Open-Meteo](https://open-meteo.com/en/docs/climate-api)
  under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  EC-Earth consortium and MRI Japan. Air forecasts use CAMS Global via
  Open-Meteo. Station trends come from NOAA CO-OPS.
- Globe imagery uses [NASA Earth Observatory Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/)
  (August 2004) with added shading. Coast tests use NOAA ETOPO 2022.
  Storm counts use [NOAA IBTrACS](https://doi.org/10.25921/82ty-9e16).
  NOAA does not endorse this project.
- City values are sampled and rounded from the
  [World Bank Climate Change Knowledge Portal](https://registry.opendata.aws/wbg-cckp/)
  (28 December 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
  Thanks to WCRP, its Working Group on Coupled Modelling, CMIP6 modelling
  groups, the Earth System Grid Federation and their funders.
