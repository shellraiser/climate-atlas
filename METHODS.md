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

The ice-tail stop uses 1.60 m, the upper edge of Table 9.9's separate low-confidence 17th–83rd percentile envelope (0.63–1.60, central value 0.88). The envelope spans different ice assumptions. It is neither a hard maximum nor an assessed likely range. [2026 Antarctic work](https://www.nature.com/articles/s41561-026-02102-1) addresses one contributor. Adding it to the total would count ice loss twice. [USGS all-ice estimate](https://www.usgs.gov/faqs/how-would-sea-level-change-if-all-glaciers-melted) is about 70 m with no assigned date. Floating ice and seasonal snow get no separate addition. The 0–70 m manual line and 0–12 m surge are test controls, with no joint frequency assigned.

[SPM.1](https://www.ipcc.ch/report/ar6/wg1/chapter/summary-for-policymakers/) supplies global warming best estimates and very likely ranges for 2041–60 and 2081–2100 above 1850–1900. [IGCC 2025](https://essd.copernicus.org/articles/18/3889/2026/) reports observed global 2016–25 warming of 1.26 °C (1.13–1.36). [WMO COP31](https://public.wmo.int/resources/publication-series/state-of-climate-update-cop/state-of-climate-update-cop31) gives about 1.47 °C for January–September 2026 only. These estimates share a reference, not an averaging period. Neither observation is extrapolated.

## Pin and shoreline

[Map code](public/map.mjs) uses Web Mercator. Decode [Terrarium](https://www.mapzen.com/blog/terrain-tile-service/) as 256R + G + B/256 − 32768 metres. Transparent, out-of-range and failed cells stay missing. Undocumented gaps encoded as ordinary heights cannot be detected. Terrain zoom 11–12 has approximately 76–38 m times cosine latitude per pixel. Actual resolution and vertical accuracy vary. EOX 2020 imagery is capped at zoom 13. USGS ImageryOnly requests the selected zoom. Imagery and height dates may differ.

A four-neighbor search from negative terrain inside the [Natural Earth ocean](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-ocean/) uses only cells at or below the line. The search covers full tiles around the view, at least 256 terrain pixels each way. Paths outside the window, small islands and thin barriers can be missed. Generalized shorelines can create false seeds. Blue includes existing sea. Amber means connectivity unresolved. Gray means missing. No color means above the selected line when shading is active and terrain loaded.

The displayed subtraction is an illustrative comparison of numbers with unmatched vertical zeros. It cannot give flood depth. [Nature 2026](https://www.nature.com/articles/s41586-026-10196-1) shows why. No matched tidal surface, land motion, storms, buildings, defenses, river flow or erosion are simulated. Venice in particular can have large grid errors. Consult [NASA's regional AR6 tool](https://sealevel.nasa.gov/data_tools/17) or [NOAA's US viewer](https://coast.noaa.gov/slr/) separately. Neither viewer's local surface is imported.

The observed gauge line uses [NOAA CO-OPS observedSL](https://api.tidesandcurrents.noaa.gov/dpapi/prod/) NTDE trend, reported error and record dates. Nearest available within 25 km by spherical distance is a context filter, not evidence of a water connection. Ten of 143 records lacked trends on review. No gauge slope is added to a projection.

## Modelled local signals

[Daily API and aggregation](public/grid.mjs) use [Open-Meteo Climate v1](https://open-meteo.com/en/docs/climate-api). EC-Earth3P-HR (29 km) and MRI-AGCM3-2-S (20 km) approximate high forcing near RCP8.5. Downscaled grids around 10 km still miss parcel detail. The EC-Earth probe at Liberty Island lacked every day in 2050. Equal calendar windows 2000–09 and 2040–49 include three leap years each. These short samples include natural variability and are not climate normals.

Per year take maximum daily peak 10 m wind (km/h), maximum 2 m temperature (°C), largest daily precipitation (mm), longest run below 1 mm/day resetting at January 1, and days with Tmax ≥30 °C, maximum wind ≥30 km/h, mean humidity ≤30% and precipitation <1 mm. This last screen is illustrative, not a validated fire index. Threshold times may differ. Fuel, ignition, smoke, gusts, heat exposure and floods are unresolved. See [IPCC Ch 11](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-11/), [Ch 12](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-12/) and [Copernicus Atlas](https://atlas.climate.copernicus.eu/) for regional context.

Average annual metrics over each decade, then equally over models present in both windows. Show later minus earlier and min/max paired model differences. No confidence interval is inferred. One model shows its name alone. Reject incomplete dates, unexpected units, missing values for the affected metric, and changed grid cells. No imputation. A manual stress test only compares user input with an earlier mean.

[CAMS Global via Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) supplies modelled US AQI and PM₂.₅ near the requested time. Global inputs are roughly 45 km and three-hourly. Display the timestamp. Reject stale responses at fetch. No direct smoke attribution, measured local reading or long-term AQI prediction.

## Refresh

1. Before a release, check IPCC errata, newer assessments, WMO and IGCC updates, station dates and API units. Review links, permissions and reference periods. Update registry, displayed dates, tables and tests together. Preserve historical baselines. Never add a component to an existing total.
2. Run `node refresh.mjs` for the four public samples. Leave time between calls. The script spaces locations and retries a rate limit once. It replaces the snapshot only after all paired metrics pass. Run `node gauges.mjs` for NOAA. Inspect changes before committing. Update station tests only after checking the official record.
3. For ocean changes, get [Natural Earth 5.1.1 ocean ZIP](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_ocean.zip). In a Python environment with Pillow and pyshp, run `python ocean.py ne_10m_ocean.zip`. Eighteen gzip bands encode one bit per cell at 120 samples/degree. The first 72 bytes are little-endian band lengths.
4. Run the README tests. Check real addresses, both imagery layers, mobile, depression and coast, single-model fallback and outage behavior. Review changed screenshots and any shifts in coverage before release.
