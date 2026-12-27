import allCountries from "world-countries";

// 193 FN-medlemmar + två observatörsstater och sju ofta efterfrågade
// självstyrande/omstridda territorier = 202 geografiska svar.
const additions = new Set(["VAT", "PSE", "TWN", "XKX", "ESH", "COK", "NIU", "GRL", "FRO"]);
const excluded = new Set(["ATA"]);
export const COUNTRIES = allCountries
  .filter(c => (c.unMember || additions.has(c.cca3)) && !excluded.has(c.cca3))
  .map(c => ({
    id: String(c.ccn3 || "").padStart(3, "0"),
    code: c.cca3,
    name: c.translations?.swe?.common || c.name.common,
    englishName: c.name.common,
    coordinates: c.latlng
  }))
  .filter(c => c.id !== "000");

if (!COUNTRIES.some(country => country.code === "XKX")) {
  COUNTRIES.push({
    id: "383",
    code: "XKX",
    name: "Kosovo",
    englishName: "Kosovo",
    coordinates: [42.6, 20.9]
  });
}

COUNTRIES.sort((a, b) => a.name.localeCompare(b.name, "sv"));

export const COUNTRY_COUNT = 202;