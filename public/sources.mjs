export const review='2026-12-28'
export const observed={decade:[1.26,1.13,1.36],partial:1.47}
const ipcc='https://www.ipcc.ch/report/ar6/wg1/chapter/'
export const sources={
 errata:['WGI corrections · 7 October 2025','https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Errata.pdf','Reviewed against the tables used here.'],
 gauges:['NOAA CO-OPS observedSL · NTDE','https://api.tidesandcurrents.noaa.gov/dpapi/prod/webapi/product/observedSL.json?units=metric','US station records. Nearest within 25 km by straight line. ARIMA trend and reported error in mm/year. No watershed or tide matching.'],
 gaugeMethod:['NOAA Derived Product API','https://api.tidesandcurrents.noaa.gov/dpapi/prod/','See Observed Sea Levels. Record spans vary. Check station notes before use.'],
 sea:['IPCC WGI 2021 · Table 9.9','https://ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter09.pdf#page=92','Global mean sea change from 1995–2014. Medium-confidence processes give medians and likely ranges. Separate SSP5-8.5 envelopes include uncertain ice loss.'],
 limits:['IPCC WGI 2021 · SPM B.5.3',ipcc+'summary-for-policymakers/','Under very high emissions, rises approaching 2 m by 2100 and 5 m by 2150 cannot be ruled out. Low confidence. These are high ends, not forecasts.'],
 long:['IPCC WGI 2021 · Table 9.10','https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter09.pdf#page=95','Global sea rise from 1995–2014 over 2,000 years after peak warming. Medium agreement, limited evidence.'],
 commitment:['IPCC WGI 2021 · SPM B.5.4',ipcc+'summary-for-policymakers/','Low confidence in the 2,000-year estimates for 1.5°C, 2°C and 5°C. Sea level keeps rising beyond that period.'],
 peak:['IPCC WGI 2021 · Technical Summary',ipcc+'technical-summary/','Peak warming above 1850–1900. Long-term ranges describe commitments, without a calendar date or odds.'],
 synthesis:['AR6 synthesis 2023 · Fig 3.4','https://www.ipcc.ch/report/ar6/syr/figures/figure-3-4/','Cross-check for 2050 and 2100 endpoints. Uses 0.29 m at the high 2050 end, as in Table 9.9.'],
 temp:['IPCC WGI 2021 · SPM.1',ipcc+'summary-for-policymakers/','Global surface warming from 1850–1900. Best estimate and very likely range over 20 years.'],
 ice:['USGS · All glaciers','https://www.usgs.gov/faqs/how-would-sea-level-change-if-all-glaciers-melted','Approximate global equivalent only. No assigned year or likelihood. No extra rise from floating ice.'],
 igcc:['IGCC 2025 · ESSD 2026','https://essd.copernicus.org/articles/18/3889/2026/','Observed warming, 2016–2025 and reported uncertainty. Historical global average.'],
 wmo:['WMO · November 2026','https://public.wmo.int/resources/publication-series/state-of-climate-update-cop/state-of-climate-update-cop31','Preliminary global estimate, January–September only. Approximate point estimate.'],
 datum:['Nature · 2026','https://www.nature.com/articles/s41586-026-10196-1','Coastal sea height does not equal a universal zero. No global correction applied.'],
 antarctic:['Nature Geoscience · 2026','https://www.nature.com/articles/s41561-026-02102-1','Antarctic component study through 2100. Model choices matter. No addition to AR6.'],
 nasa:['NASA IPCC AR6 regional tool','https://sealevel.nasa.gov/data_tools/17','Regional relative changes vary. Compare offshore separately.'],
 noaa:['NOAA Sea Level Rise Viewer','https://coast.noaa.gov/slr/','US coastal coverage relative to local higher high water. Different baseline.'],
 regional:['Copernicus Interactive Climate Atlas','https://atlas.climate.copernicus.eu/','Regional model comparisons. No regional values imported here.'],
 extremes:['IPCC WGI 2021 · Ch 11',ipcc+'chapter-11/','Heavy rain, heat, drought and wind extremes. Global changes need local checks.'],
 regions:['IPCC WGI 2021 · Ch 12',ipcc+'chapter-12/','Regional driver assessments. Fire weather differs from fire occurrence.'],
 climate:['Open-Meteo Climate v1','https://open-meteo.com/en/docs/climate-api','Daily grid. EC-Earth consortium (29 km) and MRI Japan (20 km). Bias adjustment and downscaling cannot resolve addresses. No 2100 estimates.'],
 cams:['CAMS Global · Open-Meteo v1','https://open-meteo.com/en/docs/air-quality-api','Copernicus Atmosphere Monitoring Service via Open-Meteo. Model US AQI and PM₂.₅ for the displayed UTC time. Smoke source unknown. No error range provided.'],
 aws:['Mapzen Terrarium v1 · AWS','https://registry.opendata.aws/terrain-tiles/','Mixed dates and sources. Pixel spacing is not accuracy. Vertical error and local reference unresolved.'],
 etopo:['NOAA ETOPO 2022','https://www.ncei.noaa.gov/products/etopo-global-relief-model','60 arc-second surface heights. Global coast tests use a rough terrain zero, not local sea level.'],
 natural:['Natural Earth · 1:10 million','https://www.naturalearthdata.com/downloads/10m-physical-vectors/','Ocean, lakes, glaciers and ice shelves. Coastlines may differ from the satellite photo.'],
 ocean:['Natural Earth 5.1.1','https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-ocean/','Generalized 1:10 million ocean at 1/120° sampling. Small islands or channels may be missing.'],
 eox:['Sentinel-2 cloudless 2020','https://s2maps.eu/','EOX mosaic. Approx. 10 m source pixels. Zoom above 13 enlarges tiles. Cloud and coverage gaps possible.'],
 license:['EOX non-commercial licence','https://creativecommons.org/licenses/by-nc-sa/4.0/','Map with separate shading.'],
 usgs:['USGS aerial','https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer','US imagery varies in date and resolution. Blank tiles possible outside coverage.'],
 osm:['© OpenStreetMap contributors','https://www.openstreetmap.org/copyright','Geocoding via Photon. Matches may be approximate or outdated. Verify the pin.'],
 marble:['NASA Blue Marble · August 2004','https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/','NASA Earth Observatory, Blue Marble Next Generation with topography and bathymetry. Historical composite. Shading and atmosphere for display only.'],
 photon:['Photon demo API','https://github.com/komoot/photon','User-submitted lookups only. Service availability and accuracy vary.']
}
export function link(a,key){
 a.href=sources[key][1]
 a.target='_blank'
 a.rel='noopener noreferrer'
}
export function references(){
 document.querySelectorAll('[data-ref]').forEach(a=>link(a,a.dataset.ref))
 for(const [key,[name,,detail]] of Object.entries(sources)){
   const p=document.createElement('p'),a=document.createElement('a')
   link(a,key);a.textContent=name;p.append(a,' · '+detail)
   document.getElementById('registry').append(p)
 }
}
