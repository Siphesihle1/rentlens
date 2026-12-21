/**
 * Generates packages/shared/src/data/sa-locations.ts from open datasets.
 *
 * Sources:
 *  - opendb.co.za "South African Postal Codes & Coordinates" CSV
 *    (provinces, districts, municipalities, cities, towns and a handful of suburbs)
 *  - AfriGIS "Suburbs" layer via Western Cape Government GIS (Western Cape suburbs)
 *  - A small curated list of well-known suburbs for the other major metros
 *
 * Run: node scripts/build-locations.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const OUT_FILE = path.join(__dirname, "..", "src", "data", "sa-locations.ts");

// ---------------------------------------------------------------- CSV parsing
function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

const csvText = fs.readFileSync(path.join(DATA_DIR, "places.csv"), "utf8").trim();
const csvLines = csvText.split(/\r?\n/);
const header = parseCsvLine(csvLines[0]);
const rows = csvLines.slice(1).map((line) => {
  const cells = parseCsvLine(line);
  return Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""]));
});
const byId = new Map(rows.map((r) => [r.id, r]));

function chain(row) {
  const out = [];
  let cur = row;
  let guard = 0;
  while (cur && guard++ < 10) {
    out.unshift(cur);
    cur = byId.get(cur.parent);
  }
  return out;
}

// ---------------------------------------------------------------- helpers
const PROVINCE_CODES = {
  "Eastern Cape": "EC",
  "Free State": "FS",
  Gauteng: "GP",
  "KwaZulu-Natal": "KZN",
  Limpopo: "LP",
  Mpumalanga: "MP",
  "Northern Cape": "NC",
  "North West": "NW",
  "Western Cape": "WC",
};

function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cleanName(name) {
  return name.replace(/\s*\(.*\)\s*$/, "").trim();
}

function num(value) {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? Math.round(n * 10000) / 10000 : null;
}

// ---------------------------------------------------------------- build tree
const provinces = new Map();
for (const row of rows.filter((r) => r.place_type === "province")) {
  const code = PROVINCE_CODES[row.eng];
  if (!code) throw new Error(`Unknown province: ${row.eng}`);
  provinces.set(row.eng, {
    code,
    name: row.eng,
    slug: slugify(row.eng),
    latitude: num(row.latitude) ?? 0,
    longitude: num(row.longitude) ?? 0,
    municipalities: new Map(),
    raw: row,
  });
}

for (const row of rows) {
  if (!["metro_municipality", "local_municipality"].includes(row.place_type)) continue;
  const ch = chain(row);
  const prov = ch.find((c) => c.place_type === "province");
  const province = provinces.get(prov?.eng);
  if (!province) continue;
  const id = `${province.code}-${slugify(row.eng)}`;
  province.municipalities.set(row.id, {
    id,
    name: row.eng,
    type: row.place_type === "metro_municipality" ? "metro" : "local",
    latitude: num(row.latitude),
    longitude: num(row.longitude),
    towns: new Map(),
    rawId: row.id,
  });
}

function findMunicipality(ch) {
  for (let i = ch.length - 1; i >= 0; i--) {
    const c = ch[i];
    if (["metro_municipality", "local_municipality"].includes(c.place_type)) return c;
  }
  return null;
}

function addTown(row) {
  const ch = chain(row);
  const prov = ch.find((c) => c.place_type === "province");
  const province = provinces.get(prov?.eng);
  const muniRow = findMunicipality(ch);
  const muni = province?.municipalities.get(muniRow?.id);
  if (!province || !muni) return null;

  const idx = ch.indexOf(row);
  const parentTown = ch
    .slice(0, idx)
    .reverse()
    .find((c) => ["town", "city", "suburb"].includes(c.place_type));

  const displayName = cleanName(row.eng);
  const label = parentTown ? `${displayName} (${cleanName(parentTown.eng)})` : displayName;
  const id = `${muni.id}-${slugify(label)}`;
  const town = {
    id,
    name: displayName,
    label,
    kind: row.place_type === "city" ? "city" : "town",
    latitude: num(row.latitude) ?? muni.latitude ?? province.latitude,
    longitude: num(row.longitude) ?? muni.longitude ?? province.longitude,
    suburbs: new Map(),
    rawId: row.id,
    provinceCode: province.code,
    municipalityName: muni.name,
  };
  muni.towns.set(row.id, town);
  return town;
}

const townsByRawId = new Map();
for (const row of rows.filter((r) => ["city", "town", "suburb"].includes(r.place_type))) {
  const town = addTown(row);
  if (town) townsByRawId.set(row.id, town);
}

// Attach the handful of suburbs that exist in the base CSV
for (const row of rows.filter((r) => r.place_type === "suburb")) {
  const ch = chain(row);
  const parent = [...ch].reverse().find((c) => ["town", "city"].includes(c.place_type));
  const town = parent ? townsByRawId.get(parent.id) : null;
  if (!town) continue;
  const name = cleanName(row.eng);
  const key = slugify(name);
  if (!town.suburbs.has(key)) {
    town.suburbs.set(key, {
      id: `${town.id}-${key}`,
      name,
      latitude: num(row.latitude) ?? town.latitude,
      longitude: num(row.longitude) ?? town.longitude,
    });
  }
}

// ---------------------------------------------------------------- Western Cape suburbs (AfriGIS)
const wcPath = path.join(DATA_DIR, "wc-suburbs.json");
if (fs.existsSync(wcPath)) {
  const wc = JSON.parse(fs.readFileSync(wcPath, "utf8"));
  const wcTowns = new Map();
  for (const prov of provinces.values()) {
    if (prov.code !== "WC") continue;
    for (const muni of prov.municipalities.values()) {
      for (const town of muni.towns.values()) {
        const key = slugify(town.name);
        if (!wcTowns.has(key)) wcTowns.set(key, []);
        wcTowns.get(key).push(town);
      }
    }
  }
  let added = 0;
  let skipped = 0;
  for (const feature of wc.features ?? []) {
    const a = feature.attributes;
    const townName = slugify(cleanName(a.TOWN ?? ""));
    const suburbName = cleanName(a.SUBURB ?? "");
    if (!townName || !suburbName) continue;
    const candidates = wcTowns.get(townName);
    if (!candidates || candidates.length === 0) {
      skipped++;
      continue;
    }
    // Prefer a town inside the City of Cape Town metro when names repeat
    const town = candidates.find((t) => t.municipalityName === "City of Cape Town") ?? candidates[0];
    const key = slugify(suburbName);
    if (key === slugify(town.name) || town.suburbs.has(key)) continue;
    town.suburbs.set(key, {
      id: `${town.id}-${key}`,
      name: suburbName,
      latitude: num(a.BL_LAT) ?? town.latitude,
      longitude: num(a.BL_LONG) ?? town.longitude,
    });
    added++;
  }
  console.log(`Western Cape suburbs: added ${added}, skipped ${skipped} (town not in base data)`);
}

// ---------------------------------------------------------------- curated suburbs for other metros
// Approximate coordinates are used only as map centres / labels for the location picker.
const CURATED = {
  Johannesburg: {
    Rosebank: [-26.1445, 28.0436],
    Melville: [-26.175, 27.996],
    Greenside: [-26.15, 28.005],
    Parkhurst: [-26.139, 28.018],
    Bryanston: [-26.051, 28.052],
    Fourways: [-26.017, 28.008],
    Sunninghill: [-26.032, 28.083],
    Braamfontein: [-26.192, 28.035],
    Kensington: [-26.183, 28.097],
    Norwood: [-26.158, 28.084],
    Observatory: [-26.176, 28.087],
    "Houghton Estate": [-26.153, 28.056],
    Illovo: [-26.131, 28.05],
    Melrose: [-26.137, 28.064],
    "Orange Grove": [-26.157, 28.077],
    Craighall: [-26.113, 28.027],
    Rivonia: [-26.061, 28.059],
    Woodmead: [-26.047, 28.094],
    "Auckland Park": [-26.186, 27.994],
    Westdene: [-26.182, 27.983],
    Northcliff: [-26.143, 27.946],
    Cresta: [-26.134, 27.974],
    Linden: [-26.14, 27.995],
    "Randpark Ridge": [-26.101, 27.947],
    Honeydew: [-26.087, 27.931],
    Parktown: [-26.18, 28.04],
    "Parktown North": [-26.141, 28.024],
  },
  Pretoria: {
    Hatfield: [-25.749, 28.237],
    Brooklyn: [-25.771, 28.24],
    Menlyn: [-25.783, 28.276],
    Waterkloof: [-25.784, 28.225],
    Lynnwood: [-25.766, 28.267],
    Sunnyside: [-25.752, 28.205],
    Arcadia: [-25.746, 28.217],
    Groenkloof: [-25.781, 28.214],
    Erasmuskloof: [-25.813, 28.259],
    "Faerie Glen": [-25.784, 28.3],
    "Moreleta Park": [-25.823, 28.296],
    Wapadrand: [-25.796, 28.333],
    "Silver Lakes": [-25.774, 28.365],
    Hazeldean: [-25.789, 28.373],
    Garsfontein: [-25.809, 28.3],
    Montana: [-25.683, 28.258],
    Doornpoort: [-25.661, 28.236],
    Gezina: [-25.719, 28.208],
    Elarduspark: [-25.837, 28.267],
  },
  Durban: {
    "Umhlanga Rocks": [-29.732, 31.083],
    Morningside: [-29.823, 31.023],
    Berea: [-29.85, 31.03],
    Glenwood: [-29.87, 30.99],
    Musgrave: [-29.844, 30.998],
    Westville: [-29.831, 30.925],
    "La Lucia": [-29.752, 31.067],
    "Durban North": [-29.787, 31.033],
    Bluff: [-29.925, 31.0],
    Overport: [-29.841, 30.995],
    "Reservoir Hills": [-29.806, 30.958],
    Chatsworth: [-29.91, 30.89],
    Phoenix: [-29.79, 30.99],
    Kloof: [-29.78, 30.83],
    Hillcrest: [-29.78, 30.76],
  },
  "Gqeberha (Port Elizabeth)": {
    Summerstrand: [-33.993, 25.657],
    Humewood: [-33.978, 25.635],
    Walmer: [-33.98, 25.58],
    "Newton Park": [-33.938, 25.57],
    Lorraine: [-33.958, 25.51],
    "Mount Croix": [-33.957, 25.609],
    "Richmond Hill": [-33.962, 25.61],
    Greenacres: [-33.936, 25.576],
    "Kabega Park": [-33.929, 25.499],
  },
  Bloemfontein: {
    Westdene: [-29.105, 26.196],
    Universitas: [-29.123, 26.185],
    "Fichardt Park": [-29.149, 26.186],
    Heuwelsig: [-29.093, 26.25],
    "Langenhoven Park": [-29.09, 26.166],
    Wilgehof: [-29.136, 26.19],
    Arboretum: [-29.09, 26.23],
    Northridge: [-29.07, 26.23],
  },
  "East London": {
    Nahoon: [-32.98, 27.93],
    Gonubie: [-32.94, 28.02],
    Vincent: [-32.99, 27.91],
    Selborne: [-33.0, 27.91],
    Cambridge: [-32.97, 27.88],
    "Beacon Bay": [-32.97, 27.95],
    "Bunkers Hill": [-32.99, 27.89],
  },
  Polokwane: {
    Bendor: [-23.88, 29.47],
    "Fauna Park": [-23.87, 29.46],
    "Flora Park": [-23.88, 29.48],
    "Ivy Park": [-23.9, 29.46],
    Nirvana: [-23.85, 29.44],
    Sterkpark: [-23.86, 29.49],
    Welgelegen: [-23.89, 29.5],
  },
  Mbombela: {
    "West Acres": [-25.475, 30.96],
    Sonheuwel: [-25.48, 30.98],
    Riverside: [-25.46, 30.97],
    Steiltes: [-25.49, 30.99],
    Rockliff: [-25.47, 31.0],
  },
  Kimberley: {
    "Hadison Park": [-28.75, 24.78],
    Belgravia: [-28.74, 24.78],
    "Monument Heights": [-28.76, 24.75],
    "New Park": [-28.73, 24.77],
    Royldene: [-28.75, 24.79],
  },
  Pietermaritzburg: {
    Scottsville: [-29.62, 30.39],
    Pelham: [-29.63, 30.38],
    Wembley: [-29.61, 30.37],
    Clarendon: [-29.61, 30.39],
    Athlone: [-29.6, 30.4],
    Hayfields: [-29.6, 30.42],
    Montrose: [-29.59, 30.36],
    Bisley: [-29.61, 30.4],
  },
  Rustenburg: {
    "Safari Gardens": [-25.66, 27.24],
    Cashan: [-25.64, 27.22],
    "Protea Park": [-25.67, 27.25],
    Geelhoutpark: [-25.64, 27.25],
    Waterkloof: [-25.65, 27.26],
  },
};

const townNameIndex = new Map();
for (const prov of provinces.values()) {
  for (const muni of prov.municipalities.values()) {
    for (const town of muni.towns.values()) {
      const key = slugify(town.name);
      if (!townNameIndex.has(key)) townNameIndex.set(key, []);
      townNameIndex.get(key).push(town);
    }
  }
}

const CURATED_TOWN_ALIASES = { Mbombela: "Nelspruit" };

let curatedAdded = 0;
for (const [townName, suburbs] of Object.entries(CURATED)) {
  const lookupName = CURATED_TOWN_ALIASES[townName] ?? townName;
  const candidates = townNameIndex.get(slugify(cleanName(lookupName))) ?? [];
  const town = candidates[0];
  if (!town) {
    console.warn(`Curated suburbs skipped — town not found: ${townName}`);
    continue;
  }
  for (const [name, [lat, lng]] of Object.entries(suburbs)) {
    const key = slugify(name);
    if (town.suburbs.has(key)) continue;
    town.suburbs.set(key, { id: `${town.id}-${key}`, name, latitude: lat, longitude: lng });
    curatedAdded++;
  }
}
console.log(`Curated suburbs added: ${curatedAdded}`);

// ---------------------------------------------------------------- serialise
const out = [];
for (const prov of [...provinces.values()].sort((a, b) => a.name.localeCompare(b.name))) {
  out.push({
    code: prov.code,
    name: prov.name,
    slug: prov.slug,
    latitude: prov.latitude,
    longitude: prov.longitude,
    municipalities: [...prov.municipalities.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((m) => ({
        id: m.id,
        name: m.name,
        type: m.type,
        latitude: m.latitude,
        longitude: m.longitude,
        towns: [...m.towns.values()]
          .sort((a, b) => a.label.localeCompare(b.label))
          .map((t) => ({
            id: t.id,
            name: t.name,
            label: t.label,
            kind: t.kind,
            latitude: t.latitude,
            longitude: t.longitude,
            suburbs: [...t.suburbs.values()]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((s) => ({ id: s.id, name: s.name, latitude: s.latitude, longitude: s.longitude })),
          })),
      })),
  });
}

const totals = out.reduce(
  (acc, p) => {
    acc.provinces++;
    for (const m of p.municipalities) {
      acc.municipalities++;
      for (const t of m.towns) {
        acc.towns++;
        acc.suburbs += t.suburbs.length;
      }
    }
    return acc;
  },
  { provinces: 0, municipalities: 0, towns: 0, suburbs: 0 },
);
console.log("Generated totals:", totals);

const banner = `// AUTO-GENERATED by scripts/build-locations.mjs — do not edit by hand.\n// Sources: opendb.co.za places CSV; AfriGIS / Western Cape Government GIS suburbs layer;\n// curated suburb names & approximate coordinates for major metros.\n/* eslint-disable */\n`;
const body = `${banner}
export interface SaSuburb {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface SaTown {
  id: string;
  name: string;
  label: string;
  kind: "city" | "town";
  latitude: number;
  longitude: number;
  suburbs: SaSuburb[];
}

export interface SaMunicipality {
  id: string;
  name: string;
  type: "metro" | "local";
  latitude: number | null;
  longitude: number | null;
  towns: SaTown[];
}

export interface SaProvince {
  code: SaProvinceCode;
  name: string;
  slug: string;
  latitude: number;
  longitude: number;
  municipalities: SaMunicipality[];
}

export type SaProvinceCode = "EC" | "FS" | "GP" | "KZN" | "LP" | "MP" | "NC" | "NW" | "WC";

export const SA_PROVINCES: SaProvince[] = ${JSON.stringify(out, null, 2)};
`;

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, body);
console.log(`Wrote ${OUT_FILE} (${(body.length / 1024).toFixed(0)} KB)`);
