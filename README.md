# Climate Atlas

Pick a place and see where a higher sea could reach low ground.
Compare nearby tide records, climate models and today's air forecast.

**For noncommercial exploration only.** Never use this map to decide
safety, property value or insurance. Flood depth is unknown.

![Liberty Island with blue ocean paths beside the 2100 water controls](evidence/map-desktop.png)

*Local map · Liberty Island · 28 December 2026. The intermediate scenario
shows a global rise of 0.56 m from 1995–2014. Local rise can differ.*

## Try the map

1. Choose **Liberty Island** or another sample. For other places, enter a
   landmark, address or coordinates (latitude first) and select **Find**.
   Check the match. Tap, drag or use the arrow keys to move the pin.
2. Choose **US aerial** for US detail. Zoom changes the view, but the
   height grid stays coarse. Toggle **Shading** to see the land underneath.
3. Compare **Baseline**, **2050** and **2100**. The first five slider
   stops change emissions. The last two explore an uncertain 2100 ice
   outcome and all land ice melting with no date. Manual level and surge
   are separate tests. **Baseline** clears surge.
4. Scroll to **Local signals**. Liberty Island, Denver Capitol, Badwater Basin
   and Venice include saved comparisons. **Load local models** requests
   fresh data. **Check air now** gets a forecast. Neither follows the slider.

<img src="evidence/map-phone.png" width="300" alt="Liberty Island on a phone with shading off and the water slider below the photo">

*Phone · Same pin and scenario, with shading off.*

## Read the colors

| With shading on | What the grid shows |
| --- | --- |
| Blue | A low path to the ocean, including existing sea |
| Amber | Low ground with no confirmed path |
| Gray | Missing heights |

Ground and sea heights use different reference points. The map can miss
barriers, drainage and distant paths. Even unshaded land can flood.

The IPCC scenarios describe global sea level. A nearby US tide gauge
shows past change. The climate models compare 2000–09 with 2040–49
under high emissions. These short samples can miss local extremes.
See [methods, dates and sources](METHODS.md).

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
Providers may log requests, including visits to source links.
Use a public landmark for sensitive areas.

Imagery, heights, search and fresh readings need internet access.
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

## Preview only · Globe and climate fit

These screens come from a separate local build (`88f44e3`, 28 December
2026). **This branch runs the local map above.** Its tests and upload
do not include the preview app.

![Globe beside the country filter set to Japan with 66 sampled places](evidence/preview-country.png)

*Where to move · Japan has 66 of 3,088 sampled places. City comparisons
use 2040–59 projections under SSP2-4.5.*

![Philadelphia City Hall climate fit with four planning dates from 2031 to 2046](evidence/preview-fit.png)

*Climate fit · The City Hall sample scores how often two models meet
example limits. The score is separate from city ranks and gives no odds
of safety.*

![North Atlantic globe beside regional hazard cards showing a count of two storms](evidence/preview-hazards.png)

*Hazards · Two major storm tracks crossed this 5° box in 1981–2020.
Unknown means the sample lacks evidence.*

## Credits and reuse

- US aerial views use [USGS The National Map](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer).
  Terrain comes from [Mapzen via AWS](https://registry.opendata.aws/terrain-tiles/).
  Ocean outlines and preview places come from [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/).
- The satellite layer and archived Venice overlay use Sentinel-2 cloudless –
  [https://s2maps.eu](https://s2maps.eu/) by EOX IT Services GmbH
  (Contains modified Copernicus Sentinel data 2020).
  [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
  Search data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Climate summaries and fit use [Open-Meteo](https://open-meteo.com/en/docs/climate-api)
  under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  EC-Earth consortium and MRI Japan. Air forecasts use CAMS Global via
  Open-Meteo. Station trends come from NOAA CO-OPS.
- Preview globe imagery uses [NASA Earth Observatory Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/)
  (August 2004) with added shading. Coast tests use NOAA ETOPO 2022.
  Storm counts use [NOAA IBTrACS](https://doi.org/10.25921/82ty-9e16).
  NOAA does not endorse this project.
- Preview city values are sampled and rounded from the
  [World Bank Climate Change Knowledge Portal](https://registry.opendata.aws/wbg-cckp/)
  (28 December 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
  Thanks to WCRP, its Working Group on Coupled Modelling, CMIP6 modelling
  groups, the Earth System Grid Federation and their funders.
