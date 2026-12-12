/*
 * test.mjs — loads the built editor under jsdom against a mocked PokéRogue API.
 * Verifies: boot/load, tab rendering, presets, and the updateall payload.
 */
import { JSDOM } from "jsdom";
import fs from "node:fs";

const dom = new JSDOM(
  '<!doctype html><html><head></head><body><div id="app"></div></body></html>',
  { url: "https://pokerogue.net/", runScripts: "outside-only" }
);
const { window } = dom;
window.document.cookie = "pokerogue_sessionId=TESTTOKEN";

const system = {
  trainerId: 1,
  secretId: 2,
  gender: 1,
  dexData: {
    "1": { seenAttr: 0, caughtAttr: 0, natureAttr: 0, seenCount: 0, caughtCount: 0, hatchedCount: 0, ivs: [0, 0, 0, 0, 0, 0], ribbons: { payload: 0 } }
  },
  starterData: {
    "1": { moveset: null, eggMoves: 0, candyCount: 0, friendship: 0, abilityAttr: 1, passiveAttr: 0, valueReduction: 0, classicWinCount: 0, pity: [0, 0] }
  },
  gameStats: {},
  unlocks: {},
  achvUnlocks: {},
  voucherUnlocks: {},
  voucherCounts: { "0": 0, "1": 0, "2": 0, "3": 0 },
  eggs: [{ id: 1, tier: 0, sourceType: 0, hatchWaves: 20, timestamp: 1, variantTier: 0, isShiny: false, species: 1, eggMoveIndex: 0, overrideHiddenAbility: false }],
  gameVersion: "1.12.2",
  timestamp: 1,
  eggPity: [0, 0],
  unlockPity: [0, 0],
  appliedMigrators: {}
};

const session = {
  seed: "x", playTime: 1, gameMode: 0,
  party: [{
    species: 25, nickname: "Pika", level: 50, exp: 1234, hp: 100, stats: [150, 90, 70, 120, 90, 150],
    ivs: [31, 31, 31, 31, 31, 31], nature: 13, abilityIndex: 0, shiny: true, variant: 1, luck: 2,
    friendship: 70, status: null, moveset: [{ moveId: 85, ppUsed: 2, ppUp: 0 }]
  }],
  enemyParty: [], modifiers: [{ player: true, typeId: "SHINY_CHARM", typePregenArgs: null, args: [], stackCount: 3, className: "Modifier" }],
  enemyModifiers: [], arena: { biome: 1 }, pokeballCounts: {}, money: 100, score: 0,
  waveIndex: 1, battleType: 0, trainer: null, gameVersion: "1.12.2", name: "run",
  timestamp: 1, challenges: [], mysteryEncounterType: -1, playerFaints: 0
};

const calls = [];
window.fetch = async (url, opts) => {
  calls.push({ url: String(url), opts });
  const u = String(url);
  const mk = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, text: async () => body, json: async () => JSON.parse(body) });
  if (u.includes("/account/info")) return mk(JSON.stringify({ username: "Tester", lastSessionSlot: 0, discordId: "", googleId: "", hasAdminRole: false }));
  // atlas JSON + sheet PNG for the sprite previews
  if (/\/images\/pokemon\/variant\/[^/]+_\d+\.json$/.test(u)) return mk("not found", 404);
  if (/\/images\/pokemon\/variant\/[^/]+\.json$/.test(u)) return mk(JSON.stringify({ "1": { "abcdef": "112233" }, "2": { "abcdef": "445566" } }));
  if (u.includes("/images/pokemon/") && u.endsWith(".json")) return mk(JSON.stringify({ textures: [{ image: "x.png", size: { w: 200, h: 200 }, frames: [{ filename: "0001.png", frame: { x: 10, y: 10, w: 40, h: 38 } }] }] }));
  if (u.includes("/images/pokemon/") && u.endsWith(".png")) return mk("png");  if (u.includes("/savedata/system/get")) return mk(JSON.stringify(system));
  if (u.includes("/savedata/session/get")) return mk(JSON.stringify(session));
  if (u.includes("/savedata/system/verify")) return mk(JSON.stringify({ valid: true, systemData: null }));
  if (u.includes("/savedata/updateall")) return mk("");
  return mk("not found", 404);
};
global.window = window;
global.document = window.document;
global.fetch = window.fetch;

function assert(cond, msg) { if (!cond) { throw new Error("ASSERT FAILED: " + msg); } console.log("  ok - " + msg); }

const code = fs.readFileSync(process.argv[2] || "pokerogue-online-editor.js", "utf8");
window.eval(code);

await new Promise((r) => setTimeout(r, 60));

console.log("\n[boot]");
const P = window.PGE;
assert(!!P, "window.PGE exposed");
assert(P.state.account && P.state.account.username === "Tester", "account loaded");
assert(!!P.state.system, "system data loaded");
assert(!!P.state.session, "session data loaded");
assert(P.state.snapshot.system && P.state.snapshot.system.dexData, "snapshot captured on load");

console.log("\n[tab render]");
for (const tab of ["presets", "dex", "items", "achv", "run"]) {
  P.state.tab = tab;
  P.render();
  const body = window.document.querySelector("#pge-panel .pge-body");
  assert(body && body.children.length > 0, "tab '" + tab + "' rendered");
}
assert(window.document.querySelectorAll("#pge-panel .pge-tab").length === 5, "exactly 5 tabs (Raw JSON removed)");

console.log("\n[run tab]");
P.state.tab = "run";
P.render();
const runText = window.document.querySelector("#pge-panel .pge-body").textContent;
assert(!/Current HP/.test(runText), "party editor has no HP field");
assert(/recalculated from level, IVs and nature/.test(runText), "party editor says stats are derived");

console.log("\n[presets]");
P.unlockStarters(999);
const dex1 = P.state.system.dexData["1"];
const st1 = P.state.system.starterData["1"];
assert(dex1.caughtAttr === 255 && dex1.seenAttr === 255, "dex attrs set to all (255)");
assert(JSON.stringify(dex1.ivs) === "[31,31,31,31,31,31]", "IVs maxed");
assert(dex1.natureAttr === (1 << 26) - 2, "all natures set");
assert(st1.candyCount === 999 && st1.abilityAttr === 7 && st1.passiveAttr === 1 && st1.valueReduction === 2 && st1.eggMoves === 15, "starter maxed");

P.unlockModes();
assert(P.state.system.unlocks[0] && P.state.system.unlocks[1] && P.state.system.unlocks[2] && P.state.system.unlocks[3], "modes unlocked");
assert(Object.keys(P.state.system.achvUnlocks).length === 76, "76 achievements unlocked");

P.hatchEggs();
assert(P.state.system.eggs[0].hatchWaves === 1, "egg set to 1 wave");

console.log("\n[sync]");
await P.save();
const upd = calls.find((c) => c.url.includes("/savedata/updateall"));
assert(!!upd, "updateall called");
const sent = JSON.parse(upd.opts.body);
assert(sent.system && sent.session && sent.sessionSlotId === 0 && typeof sent.clientSessionId === "string", "updateall payload shape correct");
assert(upd.opts.headers.Authorization === "TESTTOKEN", "Authorization header = session cookie");
assert(!!upd.opts.headers["PKR-Client-Version"], "PKR-Client-Version header present");
assert(!P.state.dirty.system && !P.state.dirty.session, "dirty flags cleared after sync");

console.log("\n[sprites]");
const tick = () => new Promise((r) => setTimeout(r, 20));
P.state.tab = "dex";
P.state.speciesId = 25;
P.render();
await tick();
let crop = window.document.querySelector("#pge-panel .pge-sprite .pge-sheet-crop");
assert(!!crop, "sprite is a single cropped frame (not the whole atlas)");
assert(crop.style.backgroundImage.includes("/images/pokemon/25.png"), "normal tier uses the plain sheet");
assert(crop.style.width === "96px" && crop.style.height === "91px", "crop box is the frame size, so nothing leaks in");
assert(crop.style.backgroundSize.indexOf("500%") === 0, "atlas scaled so exactly one frame fills the box");
assert(window.document.querySelectorAll("#pge-panel .pge-sprite").length === 1, "one sprite box, no second thumbnail");

P.state.system.dexData["25"].caughtAttr = 2; // shiny tier 1
P.render();
await tick();
crop = window.document.querySelector("#pge-panel .pge-sprite .pge-sheet-crop");
assert(crop.style.backgroundImage.includes("/images/pokemon/shiny/25.png"), "tier 1 shows the shiny sheet");
assert(!calls.some((c) => /\/images\/pokemon\/variant\/25\.json$/.test(c.url)), "tier 1 needs no palette map");

P.state.system.dexData["25"].caughtAttr = 2 | 32; // shiny tier 2
P.render();
await tick();
crop = window.document.querySelector("#pge-panel .pge-sprite .pge-sheet-crop");
assert(calls.some((c) => /\/images\/pokemon\/variant\/25\.json$/.test(c.url)), "tier 2 pulls the palette map");
assert(crop.style.backgroundImage.includes("/images/pokemon/25.png"), "tier 2 recolours the normal sheet (no canvas in jsdom)");
assert(window.document.querySelectorAll("#pge-panel .pge-sprite").length === 1, "still one sprite box after picking a tier");

P.state.system.dexData["25"].caughtAttr = 1; // back to non-shiny
P.state.system.dexData["1"].caughtAttr = 1;  // presets test maxed this one earlier
P.state.speciesId = 1;
P.render();
await tick();
crop = window.document.querySelector("#pge-panel .pge-sprite .pge-sheet-crop");
assert(crop.style.backgroundImage.includes("/images/pokemon/1.png"), "switching species loads the new sheet");

P.state.tab = "items";
P.render();
const vicons = [...window.document.querySelectorAll("#pge-panel .pge-vrow .pge-vicon")];
assert(vicons.length === 4, "four voucher rows, each with an icon");
assert(vicons[0].getAttribute("src").endsWith("/images/items/coupon.png"), "Regular voucher uses coupon.png");
assert(vicons[3].getAttribute("src").endsWith("/images/items/golden_mystic_ticket.png"), "Golden voucher uses golden_mystic_ticket.png");
assert(window.document.querySelectorAll("#pge-panel .pge-vrow input").length === 4, "voucher rows keep their numeric inputs");
assert(!!window.document.querySelector("#pge-panel .pge-micro"), "egg row shows a species sprite");

console.log("\n[achievements tab]");
P.state.tab = "achv"; P.render();
assert(window.document.querySelectorAll("#pge-panel .pge-achv").length === 76, "76 achievement rows rendered");
assert(typeof P.state.system.achvUnlocks["CLASSIC_VICTORY"] === "number", "achievement has an unlock timestamp");
const achvIcons = [...window.document.querySelectorAll("#pge-panel .pge-achv .pge-achv-icon")];
assert(achvIcons.length === 76, "every achievement row has an icon");
assert(achvIcons[0].getAttribute("src").endsWith("/images/items/classic_ribbon_default.png"), "CLASSIC_VICTORY uses its real item icon");
assert(!achvIcons.some((i) => i.classList.contains("pge-sprite-off")), "no achievement icon is missing");

console.log("\n[clean slate]");
P.cleanSlate();
const cs = P.state.system;
assert(cs.trainerId === 1 && cs.secretId === 2, "trainer identity preserved");
assert(cs.dexData["25"].caughtAttr === 0, "non-default species wiped (Pikachu)");
assert(cs.dexData["1"].caughtAttr === 157, "default starter kept (Bulbasaur)");
assert(cs.dexData["1"].ivs.every((v) => v === 15), "default starter IVs reset to 15");
assert(cs.starterData["1"].abilityAttr === 1, "default starter keeps ability 1");
assert(Object.keys(cs.achvUnlocks).length === 0, "achievements cleared");
assert(Object.keys(cs.unlocks).length === 0, "mode unlocks cleared");
assert(cs.eggs.length === 0, "eggs cleared");
assert(cs.voucherCounts["0"] === 0, "vouchers cleared");
assert(cs.gameStats.playTime === 0 && Object.keys(cs.gameStats).length === 36, "gameStats keeps all 36 fields (server needs playTime)");

console.log("\n[header buttons]");
assert(!/Download JSON backup/.test(window.document.querySelector("#pge-panel").textContent), "backup button removed");

console.log("\nALL TESTS PASSED");
