# Methods and refresh · 2026-12-28

[Source registry](public/sources.mjs) supplies the links in the interface. [Scenario values](public/model.mjs) are SI inputs. The two registries are versioned in Git with [regression checks](tests.mjs). Dates below describe the data, not when a future event will happen.

## Global scenarios

[AR6 WGI Table 9.9](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/) gives median changes and likely ranges, in metres from the 1995–2014 global mean. These use medium-confidence processes. [Synthesis Fig. 3.4](https://www.ipcc.ch/report/ar6/syr/figures/figure-3-4/) confirms the outer scenarios. Use 0.29 m for the 2050 upper endpoint of SSP5-8.5, consistent with the table and synthesis. Some chapter prose rounds to 0.30 m. Checked the [7 October 2025 errata](https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Errata.pdf). No replacement of these inputs was identified.

| Pathway | 2050 median (likely) | 2100 median (likely) |
|---|---|---|
| SSP1-1.9 | 0.18 (0.15–0.23) | 0.38 (0.28–0.55) |
| SSP1-2.6 | 0.19 (0.16–0.25) | 0.44 (0.32–0.62) |
| SSP2-4.5 | 0.20 (0.17–0.26) | 0.56 (0.44–0.76) |
| SSP3-7.0 | 0.22 (0.18–0.27) | 0.68 (0.55–0.90) |
| SSP5-8.5 | 0.23 (0.20–0.29) | 0.77 (0.63–1.01) |

The ice-tail stop uses 1.60 m, the upper edge of Table 9.9's separate low-confidence 17th–83rd percentile envelope (0.63–1.60, central value 0.88). The envelope spans different ice assumptions. It is neither a hard maximum nor an assessed likely range. [2026 Antarctic work](https://www.nature.com/articles/s41561-026-02102-1) addresses one contributor. Adding it to the total would count ice loss twice. [USGS all-ice estimate](https://www.usgs.gov/faqs/how-would-sea-level-change-if-all-glaciers-melted) is about 70 m with no assigned date. Floating ice and seasonal snow get no separate addition. The 0–69.9 m manual line and 0–12 m surge are test controls, with no joint frequency assigned.

[SPM.1](https://www.ipcc.ch/report/ar6/wg1/chapter/summary-for-policymakers/) supplies global warming best estimates and very likely ranges for 2041–60 and 2081–2100 above 1850–1900. [IGCC 2025](https://essd.copernicus.org/articles/18/3889/2026/) reports observed global 2016–25 warming of 1.26 °C (1.13–1.36). [WMO COP31](https://public.wmo.int/resources/publication-series/state-of-climate-update-cop/state-of-climate-update-cop31) gives about 1.47 °C for January–September 2026 only. These estimates share a reference, not an averaging period. Neither observation is extrapolated.

## Beyond the ice tail

[AR6 WGI Table 9.9, 2021](https://ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter09.pdf#page=92) gives a separate low-confidence SSP5-8.5 case for 2150. The two stops show the central 1.98 m and upper edge 4.82 m of the 0.98–4.82 m envelope from 1995–2014. These are global totals. The envelope spans the 17th–83rd percentiles across different ice-loss models and expert judgments. It gives no assessed likely interval. [SPM B.5.3](https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_SPM_Stand_Alone.pdf#page=25) does not rule out rises approaching 2 m by 2100 and 5 m by 2150 under very high emissions. Those rounded heights on the slider are undated tests.

[Table 9.10](https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter09.pdf#page=95) and the [Technical Summary](https://www.ipcc.ch/report/ar6/wg1/chapter/technical-summary/) describe global commitments over 2,000 years after peak warming, with medium agreement and limited evidence. For warming of 1.5, 2, 3, 4 and 5 °C above 1850–1900 the approximate ranges are 2–3, 2–6, 4–10, 12–16 and 19–22 m from 1995–2014. The slider marks each upper edge, without assigning a date or probability. [SPM B.5.4](https://www.ipcc.ch/report/ar6/wg1/chapter/summary-for-policymakers/) gives low confidence for the 1.5, 2 and 5 °C cases.

What if compares the base sea height with one range that contains it, or the nearest range in a gap. Overlaps and ties use the lower peak for display. The comparison implies no required warming, arrival time, odds or physical limit. Manual levels use 0–69.9 m. The separate USGS extreme approximates 70 m.

## Global coast overview

[NOAA ETOPO 2022](https://doi.org/10.25921/fd45-gt74) 60 arc-second surface heights use EGM2008. [Natural Earth](https://www.naturalearthdata.com/downloads/10m-physical-vectors/) masks define ocean, lakes, glaciers and shelves. Fixed ice and lakes block travel. Four-neighbor paths wrap east to west from ocean at or below zero. Each 5 arc-minute block (about 9.3 km north to south) needs at least 13 of 25 land samples newly reached above zero. This hides narrow shores. Tides, defences, erosion and local land motion are omitted. The 0.1 m storage step says nothing about accuracy.

The local gzip file contains 4320 × 2160 little-endian unsigned 16-bit codes, row-major from the northwest corner. 0 and 65535 are omitted. Show cells with codes 1 through ten times the sea height in metres, without interpolation. SHA-256 83d3e94949f7e0f600798ad051190f2f18111d284bc98e70a9b16f66c090acd3. At 5, 20 and 70 m the grid shows 18,210, 68,602 and 238,142 cells worldwide.

Z0–3 uses an orthographic globe. Project each qualifying land block center and discard centers behind the horizon. The lowest threshold at each screen pixel wins. A single pink dot may overstate extent, especially near the rim. Counts of pixels are not areas. Comparing to baseline removes all pink. Changing height reuses the projected thresholds. Spinning and zooming rebuild them. Above Z3 each screen pixel uses the same inverse projection as the image. Nearest source cell only. Z6 switches to Web Mercator. The ruler measures the great-circle distance between two samples 40 CSS pixels apart at the center. No surge, local sea model, flood depth or ice removal is applied to this view.

## Terrain and shoreline

[Map code](public/map.mjs) uses Web Mercator from level 6. Earlier levels use a local orthographic image with a gradual transition in inverse coordinates from levels 3 to 6. Pin placement in that range solves for the matching pixel. At Z8 the viewport requests terrain even with no visible pin. While loading it can reuse a geographically aligned mosaic within two terrain zooms, or show pink below Z10. Missing tiles cannot provide a pin reading. An entirely unavailable Z8–9 grid falls back to labeled coarse data. Only a visible pin at Z12 or above within ±85° gets a numerical reading. Storm surge applies only there. All map colors follow the global sea height. Panning leaves the selected location fixed. Decode [Terrarium](https://www.mapzen.com/blog/terrain-tile-service/) as 256R + G + B/256 − 32768 metres. Transparent, out-of-range and failed cells stay missing. Undocumented gaps encoded as ordinary heights cannot be detected. Terrain tiles use the integer map zoom minus one, capped at Z12. Sample spacing is about 156543 m times cosine latitude divided by two to the terrain zoom power. Z13–18 enlarge the same height data. Actual resolution and vertical accuracy vary. EOX 2020 imagery is capped at zoom 13. USGS ImageryOnly stops at zoom 16. Higher zoom enlarges each source. Imagery and height dates may differ.

A four-neighbor search from negative terrain inside the [Natural Earth ocean](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-ocean/) uses only cells at or below the line. The search covers full tiles around the view, at least 256 terrain pixels each way. Paths outside the window, small islands and thin barriers can be missed. Generalized shorelines can create false seeds. Blue includes existing sea. Amber means connectivity unresolved. Gray means missing. No color means above the selected line when shading is active and terrain loaded.

The displayed subtraction is an illustrative comparison of numbers with unmatched vertical zeros. It cannot give flood depth. [Nature 2026](https://www.nature.com/articles/s41586-026-10196-1) shows why. No matched tidal surface, land motion, storms, buildings, defenses, river flow or erosion are simulated. Venice in particular can have large grid errors. Consult [NASA's regional AR6 tool](https://sealevel.nasa.gov/data_tools/17) or [NOAA's US viewer](https://coast.noaa.gov/slr/) separately. Neither viewer's local surface is imported.

The observed gauge line uses [NOAA CO-OPS observedSL](https://api.tidesandcurrents.noaa.gov/dpapi/prod/) NTDE trend, reported error and record dates. Nearest available within 25 km by spherical distance is a context filter, not evidence of a water connection. Ten of 143 records lacked trends on review. No gauge slope is added to a projection.

## Modelled local signals

[Daily API and aggregation](public/grid.mjs) use [Open-Meteo Climate v1](https://open-meteo.com/en/docs/climate-api). EC-Earth3P-HR (29 km) and MRI-AGCM3-2-S (20 km) approximate high forcing near RCP8.5. Downscaled grids around 10 km still miss parcel detail. The EC-Earth probe at Liberty Island lacked every day in 2050. Equal calendar windows 2000–09 and 2040–49 include three leap years each. These short samples include natural variability and are not climate normals.

Per year take maximum daily peak 10 m wind (km/h), maximum 2 m temperature (°C), largest daily precipitation (mm), longest run below 1 mm/day resetting at January 1, and days with Tmax ≥30 °C, maximum wind ≥30 km/h, mean humidity ≤30% and precipitation <1 mm. This last screen is illustrative, not a validated fire index. Threshold times may differ. Fuel, ignition, smoke, gusts, heat exposure and floods are unresolved. See [IPCC Ch 11](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-11/), [Ch 12](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-12/) and [Copernicus Atlas](https://atlas.climate.copernicus.eu/) for regional context.

Average annual metrics over each decade, then equally over models present in both windows. Show later minus earlier and min/max paired model differences. No confidence interval is inferred. One model shows its name alone. Reject incomplete dates, unexpected units, missing values for the affected metric, and changed grid cells. No imputation. A manual stress test only compares user input with an earlier mean.

[CAMS Global via Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) supplies modelled US AQI and PM₂.₅ near the requested time. Global inputs are roughly 45 km and three-hourly. Display the timestamp. Reject stale responses at fetch. No direct smoke attribution, measured local reading or long-term AQI prediction.

## Home climate fit

The [grid module](public/grid.mjs) uses the same two Open-Meteo models
above, separate from [city ranks](PLACES.md). For each model year take
the hottest day, coldest night, wettest day and longest dry spell.
The example checks are ≤35 °C, ≥−10 °C, ≤60 mm and ≤15 days below
1 mm/day. Dry runs restart each January.

The baseline uses the ten complete model years before the current year.
For +5, +10, +15 and +20 years, each decade ends four years after
the target or in 2049, whichever comes first. EC-Earth had no 2050
values at City Hall. A target beyond coverage has no score. Overlapping
decades cannot predict the weather in a single year.

Each model scores 100 × weighted hits / possible weighted hits.
Average the two scores equally. On 28 December 2026 the saved City Hall
example gave 45 and 20 for 2016–25, averaging 32.5. The range between
models leaves out other uncertainty. Missing data or no votes yield
no action. Below 50 gives Consider moving, 50 to below 80 gives Prepare,
and 80 or more gives Stay. If model bands differ or one active limit
misses at least 10 of 20 checks, Stay becomes Prepare. These prompts
exclude local hazards, cost, health, sea rise and AMOC scenarios.

To reproduce the saved annual summaries, use the grid exports
`annual(await (await fetch(fitUrl(39.95258,-75.16358,2026))).json(),2026)`.
This contacts [Open-Meteo](https://open-meteo.com/en/docs/climate-api)
and uses quota. Review cell, units, coverage and scores before replacing
the sample. See [credits and reuse](README.md#credits-and-reuse).

## Refresh

1. Before a release, check IPCC errata, newer assessments, WMO and IGCC updates, station dates and API units. Review links, permissions and reference periods. Update registry, displayed dates, tables and tests together. Preserve historical baselines. Never add a component to an existing total.
2. Run `node refresh.mjs` for the four public samples. Leave time between calls. The script spaces locations and retries a rate limit once. It replaces the snapshot only after all paired metrics pass. Run `node gauges.mjs` for NOAA. Inspect changes before committing. Update station tests only after checking the official record.
3. For ocean changes, get [Natural Earth 5.1.1 ocean ZIP](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_ocean.zip). In a Python environment with Pillow and pyshp, run `python ocean.py ne_10m_ocean.zip`. Eighteen gzip bands encode one bit per cell at 120 samples/degree. The first 72 bytes are little-endian band lengths.
4. Run the [offline checks](PAGES.md#local-checks). Review public landmarks, imagery credits, screenshots and shifts in coverage before release. Keep provider refreshes separate from automated tests.


## Regional evidence

[Data builder](build_risks.py) and [citations](public/hazards.mjs) accompany the local snapshot. Rebuild with `uv run --python 3.12 build_risks.py` and capture binary stdout. Deflate64 needs a compatible unzip. The builder checks source digests, calendars, dimensions and coordinates. An updated NOAA file needs review before its hash can change.

* [IPCC WGI](https://www.ipcc.ch/report/ar6/wg1/chapter/technical-summary/) and the [2026 European study](https://www.nature.com/articles/s41586-026-11361-2) inform weakening. A relative cooling can coexist with net warming. A separate [CESM experiment](https://doi.org/10.1029/2025GL114611) supplies [seasonal fields](https://doi.org/10.5281/zenodo.15490235). We integrate the authors' quarter-degree fields over 5° boxes using cosine latitude weights and half weights at boundaries. Mixed land and ocean. DJF and JJA temperatures compare recovery and collapse in model years 2400–2499 with RCP4.5 held at 2100 forcing. Different freshwater inputs confound the contrast. No local adjustments to baseline.
* [Monsoon experiments](https://doi.org/10.1029/2023ef003959) use other models and controls. The [Atlas](https://doi.org/10.1038/s41597-022-01739-y) polygons identify broad regions, with holes excluded. Monsoon labels require the matching land region too. Boundaries differ from study areas. [Coastal redistribution](https://doi.org/10.5194/os-22-1353-2026) concerns shorelines within regions only. No inland or parcel inference.
* [Wu et al.](https://doi.org/10.5281/zenodo.17465141) CRU monthly indices use the 1958–2024 series. A 0.5° cell needs complete paired data in 1981–2020. Count months with SPI1 ≤ −1 and STI1 ≥ 1. [NOAA IBTrACS](https://doi.org/10.25921/82ty-9e16) counts distinct main-track IDs reaching USA_SSHS 3–5 in a 5° box in 1981–2020. A storm may cross boxes. No qualifying point gives unknown exposure. No wind radius or landfall estimate. NOAA public data, no endorsement.
* The seasonal grid, monthly indices and Atlas polygons are adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Other checks describe published regional findings. Each has its own period and spatial limits. The ranking weights never use them.
