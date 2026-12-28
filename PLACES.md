# Climate Atlas place comparisons

Version 1 • 2026-12-28 • 3,088 places • 180 country or territory labels • 281 US places including Philadelphia

Use these numbers to compare projected weather at place points. They cannot establish where a person or home will be safe. The snapshot contains no ranking, loss estimates or forecasts of individual disasters.

## Reading a row

The [World Bank Climate Change Knowledge Portal (CCKP)](https://climateknowledgeportal.worldbank.org/metadata) provides downscaled CMIP6 projections. All five measures use the same 2040–2059 window and SSP2-4.5 intermediate emissions path. These are absolute levels. Each number is the published ensemble median of the models’ annual averages over those 20 years. A fractional day reflects averaging. Higher values mean more days, longer dry spells or heavier precipitation. Compare places within one column.

| Key | Annual measure | Unit | Philadelphia |
| --- | --- | --- | ---: |
| hd35 | Days reaching 35°C (95°F) | days/year | 10 |
| hi35 | Days with heat index ≥35°C (95°F) | days/year | 3.8 |
| id | Days with maximum temperature below 0°C (32°F) | days/year | 4.6 |
| cdd | Longest run of days each below 1 mm precipitation | days | 14.55 |
| rx1day | Maximum single day precipitation including melted snow | mm | 51.961 |

The two heat counts can cover the same days. Adding them would double count heat. Heat index includes humidity and uses a different set of models. A zero means the median model result rounded to zero. It offers no guarantee about a particular year. Missing grid values become JSON null and must stay unknown. All 15,440 entries in this snapshot have values.

A wet day alone cannot predict flooding. A dry spell cannot tell us whether the taps will run dry. Check local flood maps, water systems, sea level, storm surge, extreme winds, fire, smoke, building conditions and access to help separately. Single scenario medians hide model spread and rare events. Small differences may be less than model error. Decimals preserve the source for checks.

## Country and rank

[City rankings](public/places.mjs) start with the 281 US places.
Choose a country or all countries before comparing values. Each selected
measure gets one to three votes. Ignore gives it zero. Keep only places
with every selected value. No votes give no results.

For each measure, sort from low to high, starting at zero. Average
the positions of tied values. Divide by the number of eligible places
minus one and multiply by 100. The lowest weighted mean comes first.
Equal totals share a rank, ordered by ID. One place alone has no
displayed rank. Name and regional evidence filters only hide rows.

These ranks compare the selected group. They exclude the AMOC controls
and sea levels. [Home climate fit](METHODS.md#home-climate-fit) instead
checks limits at a pin using a separate pair of models.

## Place selection and sampling

1. Start with [Natural Earth 1:10m populated places, simple, v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_populated_places_simple.geojson). Keep every feature with pop_max ≥100,000. This map selection field can describe a wider urban area. It is neither a current census nor a complete list of places of that size.
2. Trim name, adm1name and adm0name. For duplicate triples retain the larger pop_max. The only duplicate among 3,089 qualifying points was Bandar Lampung, Indonesia. Sort by country, region and name. Use ne- followed by ne_id as the stable key for this release. Regional labels are blank for 27 places. Names and boundaries reflect the source and can be dated or disputed.
3. Use the GeoJSON point geometry in degrees, longitude first. Keep the original point in lon and lat. Select the nearest coordinate on each 0.25° grid axis, wrapping longitude. Ties round to the even index. There is no interpolation or search for a more favorable cell. Philadelphia at 39.945942, −75.179841 samples 40° N, 75.25° W.
4. Read time index 0 of each annual climatology grid. Keep up to two decimals for days and three for millimetres. Return the place point and all five values. No national, county or city averages enter the data.

The 3,088 points occupy 3,001 distinct cells. Adjacent towns may therefore match. Grid spacing is about 28 km north to south. A coastal cell can include ocean. A mountain cell can mix elevations. The models can miss urban heat and local rain patterns. Check site conditions before choosing a neighborhood.

## Rebuild and verification

The build script contains all six source URLs, SHA-256 digests and dependency versions. The asOf date records source access on 2026-12-28. The projection files carry a creation date of 2023-05-15. The builder reads the CCKP cmip6-x0.25 collection, ensemble-all-ssp245, annual mean climatology, median, 2040-2059. It stops on input changes. Review the new release and tests before changing digests.

Run from this folder with uv and Python 3.9–3.12. Only rebuilding needs internet. The first command checks the supplied file without changing it. The second produces a fresh copy.

```sh
uv run --no-project build_places.py --check
uv run --no-project build_places.py > rebuilt.json
```

A fresh download and rebuild matched all 581,170 bytes. SHA-256 was `fd12f7db59e1bca5982d672fd25d3e467f47ede0588f3319da715806d4f18398`.

The builder checks input hashes, unique IDs, coverage, coordinate ranges, grid axes, units, finite values, day bounds and missing versus zero. It checks each selected index against distances to every coordinate on that axis. Five fixed reference rows test 25 values read directly from the grids. The script gives the row and column indices for Philadelphia, Phoenix, Singapore, Mumbai and Reykjavík. A separate JSON check confirmed field sets, coordinates, numeric ranges and source links using HTTPS.

## Attribution and reuse

Credit the [World Bank Climate Change Knowledge Portal](https://climateknowledgeportal.worldbank.org/) for CMIP6 projections, sampled and rounded for Climate Atlas. World Bank CCKP was accessed on 2026-12-28 from the [public data registry](https://registry.opendata.aws/wbg-cckp/). See the [World Bank dataset record](https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0042297/climate-change-knowledge-portal-projected-climate-data-cmip6-0-25-degree) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep attribution, license links and a description of changes with redistributed data. Made with [Natural Earth, public domain](https://www.naturalearthdata.com/about/terms-of-use/).

The [CMIP6 terms](https://pcmdi.llnl.gov/CMIP6/TermsOfUse/TermsOfUse6-2.html) direct users to the [model license register](https://wcrp-cmip.github.io/CMIP6_CVs/docs/CMIP6_source_id_licenses.html) over older NetCDF header text. We credit the World Climate Research Programme and its Working Group on Coupled Modelling for coordinating CMIP6. We thank the modelling groups, the Earth System Grid Federation and their funders for the simulations, archive and access. See [Eyring et al. (2016), CMIP6 design](https://doi.org/10.5194/gmd-9-1937-2016).

The model lists come from the grids’ models_in_ensemble attributes. The [CMIP6 source register](https://github.com/WCRP-CMIP/CMIP6_CVs/blob/master/CMIP6_source_id.json) supplies institution IDs. All 28 models contribute to hd35 and id. The precipitation measures omit KIOST-ESM. The heat index also omits BCC-CSM2-MR and NESM3.

| Institution IDs | Models |
| --- | --- |
| CSIRO-ARCCSS | ACCESS-CM2 |
| CSIRO | ACCESS-ESM1-5 |
| BCC | BCC-CSM2-MR |
| CCCma | CanESM5 |
| CMCC | CMCC-ESM2 |
| CNRM-CERFACS | CNRM-CM6-1, CNRM-ESM2-1 |
| EC-Earth-Consortium | EC-Earth3, EC-Earth3-Veg-LR |
| CAS | FGOALS-g3 |
| NOAA-GFDL | GFDL-CM4, GFDL-ESM4 |
| NASA-GISS | GISS-E2-1-G |
| MOHC, NERC | HadGEM3-GC31-LL |
| INM | INM-CM4-8, INM-CM5-0 |
| IPSL | IPSL-CM6A-LR |
| NIMS-KMA | KACE-1-0-G |
| KIOST | KIOST-ESM |
| MIROC | MIROC6, MIROC-ES2L |
| MPI-M, DWD, DKRZ | MPI-ESM1-2-HR |
| MPI-M, AWI, DKRZ, DWD | MPI-ESM1-2-LR |
| MRI | MRI-ESM2-0 |
| NUIST | NESM3 |
| NCC | NorESM2-LM, NorESM2-MM |
| MOHC, NERC, NIMS-KMA, NIWA | UKESM1-0-LL |
