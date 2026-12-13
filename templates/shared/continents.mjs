// Adds up the map's countries by continent. Uses the UN grouping: Turkey, Cyprus and the Caucasus are in Asia, Russia is in Europe, Central America and the Caribbean are in North America.
import {codeFor} from '../map/template.mjs';
const IN={
  'Africa':'DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COG COD CIV DJI EGY GNQ ERI SWZ ETH GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MYT MAR MOZ NAM NER NGA REU RWA SHN STP SEN SYC SLE SOM ZAF SSD SDN TZA TGO TUN UGA ESH ZMB ZWE IOT ATF',
  'Asia':'AFG ARM AZE BHR BGD BTN BRN KHM CHN CYP GEO HKG IND IDN IRN IRQ ISR JPN JOR KAZ KWT KGZ LAO LBN MAC MYS MDV MNG MMR NPL PRK OMN PAK PSE PHL QAT SAU SGP KOR LKA SYR TWN TJK THA TLS TUR TKM ARE UZB VNM YEM',
  'Europe':'ALA ALB AND AUT BLR BEL BIH BGR HRV CZE DNK EST FRO FIN FRA DEU GIB GRC GGY VAT HUN ISL IRL IMN ITA JEY XKX LVA LIE LTU LUX MLT MDA MCO MNE NLD MKD NOR POL PRT ROU RUS SMR SRB SVK SVN ESP SJM SWE CHE UKR GBR',
  'North America':'AIA ATG ABW BHS BRB BLZ BMU BES VGB CAN CYM CRI CUB CUW DMA DOM SLV GRL GRD GLP GTM HTI HND JAM MTQ MEX MSR NIC PAN PRI BLM KNA LCA MAF SPM VCT SXM TTO TCA USA VIR',
  'South America':'ARG BOL BVT BRA CHL COL ECU FLK GUF GUY PRY PER SGS SUR URY VEN',
  'Oceania':'ASM AUS CXR CCK COK FJI PYF GUM HMD KIR MHL FSM NRU NCL NZL NIU NFK MNP PLW PNG PCN WSM SLB TKL TON TUV UMI VUT WLF',
  'Antarctica':'ATA'};
const OF=Object.fromEntries(Object.entries(IN).flatMap(([k,v])=>v.split(' ').map(c=>[c,k])));
export function continents(map){const n={};for(const r of map.countries)if(r.onMap!==false){const k=OF[codeFor(r)];if(k)n[k]=(n[k]||0)+r.count}return Object.entries(n).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value)}
