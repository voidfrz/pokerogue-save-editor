/*
 * build.mjs — extracts real enums from the upstream PokéRogue repo and bakes
 * them into the single-file editor, then minifies.
 *
 * No repo is cloned to disk; files are fetched from raw.githubusercontent.com.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = "https://raw.githubusercontent.com/pagefaultgames/pokerogue/beta";

async function get(u) {
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${u} -> ${r.status}`);
  return r.text();
}

/**
 * Parse a TS enum using implicit numbering (e.g. `IVYSAUR,`) and explicit
 * values (e.g. `ALOLA_RATTATA = 2019,`). Returns { [id]: NAME }.
 */
function parseEnum(src) {
  const out = {};
  let next = 0;
  for (let raw of src.split(/\r?\n/)) {
    let line = raw.replace(/\/\/.*$/, "").trim();
    if (!line || line.startsWith("/*") || line.startsWith("*")) continue;
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(?:=\s*(-?\d+))?\s*,?$/);
    if (!m) continue;
    const name = m[1];
    if (["export", "enum", "const", "let", "var"].includes(name)) continue;
    const val = m[2] !== undefined ? parseInt(m[2], 10) : next;
    out[val] = name;
    next = val + 1;
  }
  return out;
}

/** UPPER_SNAKE -> Title Case (good enough for a picker). */
function nice(n) {
  return n
    .toLowerCase()
    .split("_")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function toNamedMap(parsed) {
  const out = {};
  for (const id of Object.keys(parsed)) out[id] = nice(parsed[id]);
  return out;
}

function parseAchvKeys(src) {
  const start = src.indexOf("const achvs = {");
  if (start < 0) return [];
  const tail = src.slice(start);
  const end = tail.indexOf("\n};");
  const block = end > 0 ? tail.slice(0, end) : tail;
  const keys = [];
  for (const m of block.matchAll(/^\s{2,8}([A-Z0-9_]+)\s*:/gm)) keys.push(m[1]);
  return [...new Set(keys)];
}

/** Pull [key, localizationKey, iconImage] out of every achvs entry. */
function parseAchvEntries(src) {
  const start = src.indexOf("const achvs = {");
  if (start < 0) return [];
  const tail = src.slice(start);
  const end = tail.indexOf("\n};");
  const block = end > 0 ? tail.slice(0, end) : tail;
  const marks = [...block.matchAll(/^\s{2,8}([A-Z0-9_]+)\s*:/gm)];
  return marks.map((m, i) => {
    const chunk = block.slice(m.index, i + 1 < marks.length ? marks[i + 1].index : block.length);
    const strings = [...chunk.matchAll(/"([^"]*)"/g)].map((x) => x[1]);
    // strings[0] is the localization key; the icon is the first lowercase
    // snake_case id after it ("candy", "classic_ribbon_default", ...).
    const icon = strings.slice(1).find((s) => /^[a-z][a-z0-9_]*$/.test(s)) || "";
    return [m[1], strings[0] || "", icon];
  });
}

function prettify(s) {
  return s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

const [speciesSrc, moveSrc, achvSrc, constsSrc, localeSrc] = await Promise.all([
  get(`${SRC}/src/enums/species-id.ts`),
  get(`${SRC}/src/enums/move-id.ts`),
  get(`${SRC}/src/system/achv.ts`),
  get(`${SRC}/src/constants.ts`),
  get("https://raw.githubusercontent.com/pagefaultgames/pokerogue-locales/main/en/achv.json"),
]);

const speciesEnum = parseEnum(speciesSrc);
const species = toNamedMap(speciesEnum);
const moves = toNamedMap(parseEnum(moveSrc));

// achievement key -> { k, n (name), d (description), i (icon frame) }
const locale = JSON.parse(localeSrc);
const achv = parseAchvEntries(achvSrc).map(([key, locKey, icon]) => {
  const e = locale[locKey] || {};
  return { k: key, n: e.name || prettify(locKey), d: e.description || "", i: icon };
});

// default starters a brand-new account can pick
const nameToId = {};
for (const id of Object.keys(speciesEnum)) nameToId[speciesEnum[id]] = Number(id);
const dsIdx = constsSrc.indexOf("defaultStarterSpecies");
let defaultStarters = [];
if (dsIdx >= 0) {
  const m = constsSrc.match(/defaultStarterSpecies[^=]*=\s*\[([\s\S]*?)\]/);
  const arr = m ? m[1] : "";
  defaultStarters = [...arr.matchAll(/SpeciesId\.([A-Z0-9_]+)/g)]
    .map((x) => nameToId[x[1]])
    .filter((x) => x !== undefined);
}

const data = JSON.stringify({ species, moves, achv, defaultStarters });
console.log(
  `species=${Object.keys(species).length} moves=${Object.keys(moves).length} achv=${achv.length} defaultStarters=${defaultStarters.length} (${data.length} bytes)`,
);

let core = fs.readFileSync(path.join(HERE, "editor.core.js"), "utf8");
if (!core.includes("/*__PG_DATA__*/")) throw new Error("PG_DATA placeholder missing in editor.core.js");
core = core.replace("/*__PG_DATA__*/", `var PG_DATA=${data};`);

const outMain = path.join(HERE, "pokerogue-online-editor.js");
fs.writeFileSync(outMain, core, "utf8");
console.log(`wrote ${outMain} (${core.length} bytes)`);

let terser;
try {
  terser = require("terser");
} catch {
  terser = null;
}

if (terser) {
  const res = await terser.minify(core, {
    compress: { passes: 2 },
    mangle: true,
    format: { comments: false },
    toplevel: true,
  });
  if (res.error) throw res.error;
  const outMin = path.join(HERE, "pokerogue-online-editor.min.js");
  fs.writeFileSync(outMin, res.code, "utf8");
  console.log(`wrote ${outMin} (${res.code.length} bytes)`);
} else {
  console.warn("terser not installed — skipping minified build");
}
