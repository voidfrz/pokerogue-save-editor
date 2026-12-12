/*
 * pokerogue-online-editor.js
 * Live Save Editor & Mod GUI for pokerogue.net
 *
 * Architecture (see README for the why):
 *   - Primary: talks to the SAME server endpoints the game uses
 *     (https://api.pokerogue.net) with your own session cookie.
 *   - Secondary: if the live Phaser 4 BattleScene can be located, pushes
 *     edits into scene.gameData and calls the game's own saveAll().
 *
 * Nothing here touches localStorage; the server save is the source of truth.
 *
 * Paste into the DevTools console on https://pokerogue.net (type "allow pasting"
 * first if Chrome blocks it), or install as a userscript.
 *
 * Build:  node build.mjs   (injects PG_DATA, writes .min.js)
 */
(function () {
  "use strict";

  /*__PG_DATA__*/

  // ---------------------------------------------------------------------------
  // Constants extracted from the upstream repo
  // ---------------------------------------------------------------------------
  var CFG = {
    uiVersion: "1.3.1",
    apiBase: "https://api.pokerogue.net",
    cookieName: "pokerogue_sessionId",
    clientVersion: (typeof window !== "undefined" && window.PGE_CLIENT_VERSION) || "1.12.2",
    maxCandy: 9999,
    valueReductionMax: 2,
    allNatures: (1 << 26) - 2 // bits 1..25 = every nature
  };

  // DexAttr bits (src/enums/dex-attr.ts)
  var DEX = {
    NON_SHINY: 1,
    SHINY: 2,
    MALE: 4,
    FEMALE: 8,
    DEFAULT_VARIANT: 16,
    VARIANT_2: 32,
    VARIANT_3: 64,
    DEFAULT_FORM: 128
  };
  var BASE_ATTR = DEX.NON_SHINY | DEX.MALE | DEX.FEMALE | DEX.DEFAULT_VARIANT | DEX.DEFAULT_FORM; // 157
  var ALL_SHINY = 255; // every gender / variant / shiny bit, form 0

  var ABILITY_BITS = { "Ability 1": 1, "Ability 2": 2, "Hidden": 4 };

  var BIOMES = [
    [0, "Town"], [1, "Plains"], [2, "Grass"], [3, "Tall Grass"], [4, "Metropolis"],
    [5, "Forest"], [6, "Sea"], [7, "Swamp"], [8, "Beach"], [9, "Lake"], [10, "Seabed"],
    [11, "Mountain"], [12, "Badlands"], [13, "Cave"], [14, "Desert"], [15, "Ice Cave"],
    [16, "Meadow"], [17, "Power Plant"], [18, "Volcano"], [19, "Graveyard"], [20, "Dojo"],
    [21, "Factory"], [22, "Ruins"], [23, "Wasteland"], [24, "Abyss"], [25, "Space"],
    [26, "Construction Site"], [27, "Jungle"], [28, "Fairy Cave"], [29, "Temple"],
    [30, "Slum"], [31, "Snowy Forest"], [40, "Island"], [41, "Laboratory"], [50, "End"]
  ];

  var NATURES = [
    "Hardy", "Lonely", "Brave", "Adamant", "Naughty", "Bold", "Docile", "Relaxed",
    "Impish", "Lax", "Timid", "Hasty", "Serious", "Jolly", "Naive", "Modest", "Mild",
    "Quiet", "Bashful", "Rash", "Calm", "Gentle", "Sassy", "Careful", "Quirky"
  ];

  var STATUSES = ["None", "Poison", "Toxic", "Paralysis", "Sleep", "Freeze", "Burn", "Faint"];

  var GAME_MODES = [[0, "Classic"], [1, "Endless"], [2, "Spliced Endless"], [3, "Daily"], [4, "Challenge"]];

  var VOUCHERS = ["Regular", "Plus", "Premium", "Golden"];
  // Icon file names the game uses for each voucher tier (src/system/voucher.ts)
  var VOUCHER_ICONS = ["coupon", "pair_of_tickets", "mystic_ticket", "golden_mystic_ticket"];

  var STAT_FIELDS = [
    "playTime", "battles", "classicSessionsPlayed", "sessionsWon", "ribbonsOwned",
    "dailyRunSessionsPlayed", "dailyRunSessionsWon", "endlessSessionsPlayed",
    "highestEndlessWave", "highestLevel", "highestMoney", "highestDamage", "highestHeal",
    "pokemonSeen", "pokemonDefeated", "pokemonCaught", "pokemonHatched",
    "subLegendaryPokemonSeen", "subLegendaryPokemonCaught", "subLegendaryPokemonHatched",
    "legendaryPokemonSeen", "legendaryPokemonCaught", "legendaryPokemonHatched",
    "mythicalPokemonSeen", "mythicalPokemonCaught", "mythicalPokemonHatched",
    "shinyPokemonSeen", "shinyPokemonCaught", "shinyPokemonHatched", "pokemonFused",
    "trainersDefeated", "eggsPulled", "rareEggsPulled", "epicEggsPulled",
    "legendaryEggsPulled", "manaphyEggsPulled"
  ];

  var STAT_LABELS = {
    playTime: "Play time (s)", battles: "Battles", classicSessionsPlayed: "Classic runs",
    sessionsWon: "Runs won", ribbonsOwned: "Ribbons owned", dailyRunSessionsPlayed: "Daily runs",
    dailyRunSessionsWon: "Daily wins", endlessSessionsPlayed: "Endless runs",
    highestEndlessWave: "Best endless wave", highestLevel: "Highest level", highestMoney: "Most money",
    highestDamage: "Most damage", highestHeal: "Most healing", pokemonSeen: "Pokémon seen",
    pokemonDefeated: "Pokémon defeated", pokemonCaught: "Pokémon caught", pokemonHatched: "Pokémon hatched",
    subLegendaryPokemonSeen: "Sub-legend seen", subLegendaryPokemonCaught: "Sub-legend caught",
    subLegendaryPokemonHatched: "Sub-legend hatched", legendaryPokemonSeen: "Legendary seen",
    legendaryPokemonCaught: "Legendary caught", legendaryPokemonHatched: "Legendary hatched",
    mythicalPokemonSeen: "Mythical seen", mythicalPokemonCaught: "Mythical caught",
    mythicalPokemonHatched: "Mythical hatched", shinyPokemonSeen: "Shiny seen",
    shinyPokemonCaught: "Shiny caught", shinyPokemonHatched: "Shiny hatched", pokemonFused: "Pokémon fused",
    trainersDefeated: "Trainers beaten", eggsPulled: "Eggs pulled", rareEggsPulled: "Rare eggs",
    epicEggsPulled: "Epic eggs", legendaryEggsPulled: "Legendary eggs", manaphyEggsPulled: "Manaphy eggs"
  };

  var MOD_SUGGEST = [
    "SHINY_CHARM", "ABILITY_CHARM", "CANDY_JAR", "GOLDEN_PUNCH", "MULTI_LENS",
    "SOUL_DEW", "MEGA_BRACELET", "TERA_ORB", "AMULET_COIN", "LUCKY_EGG",
    "WIDE_LENS", "QUICK_CLAW", "EXP_SHARE", "SOOTHE_BELL", "SCOPE_LENS",
    "LEFTOVERS", "SHELL_BELL", "LIFE_ORB", "FOCUS_BAND", "KINGS_ROCK"
  ];

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  var state = {
    clientId: randId(32),
    account: null,
    slot: 0,
    system: null,
    session: null,
    snapshot: { system: null, session: null },
    dirty: { system: false, session: false },
    tab: "presets",
    speciesId: 1,
    speciesFilter: "",
    status: { msg: "Booting…", kind: "" },
    busy: false,
    serverVerification: null
  };

  var ctx = { game: null, scene: null };
  var ui = {};
  var capturedVersion = null; // learned from the game's own API calls, if any

  // Sniff the real PKR-Client-Version off the game's own savedata requests so we
  // stay correct after upstream version bumps.
  function installFetchSniffer() {
    if (window.__PGE_FETCH_SNIFF__) return;
    window.__PGE_FETCH_SNIFF__ = true;
    var orig = window.fetch;
    if (typeof orig !== "function") return;
    window.fetch = function (input, init) {
      try {
        var url = typeof input === "string" ? input : (input && input.url) || "";
        if (url.indexOf("api.pokerogue.net") >= 0 && init && init.headers) {
          var hh = init.headers, v = null;
          if (typeof hh.get === "function") v = hh.get("PKR-Client-Version");
          if (!v) {
            for (var k in hh) {
              if (String(k).toLowerCase() === "pkr-client-version") { v = hh[k]; break; }
            }
          }
          if (v) capturedVersion = v;
        }
      } catch (e) { /* ignore */ }
      return orig.apply(this, arguments);
    };
  }

  // ---------------------------------------------------------------------------
  // Tiny utilities
  // ---------------------------------------------------------------------------
  function randId(n) {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    var s = "";
    for (var i = 0; i < n; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  }
  function deepClone(o) {
    if (o === null || o === undefined) return o;
    return JSON.parse(JSON.stringify(o));
  }
  function toBig(v) {
    if (typeof v === "bigint") return v;
    if (v === null || v === undefined || v === "") return 0n;
    try { return BigInt(v); } catch (e) { return 0n; }
  }
  // Match the game's serializer: <= 0x80000000 as number, else decimal string.
  function jsonBig(v) {
    var b = toBig(v);
    return b <= 2147483648n ? Number(b) : b.toString();
  }
  function clamp(n, lo, hi) {
    n = isFinite(n) ? n : lo;
    if (hi !== undefined && n > hi) n = hi;
    if (n < lo) n = lo;
    return n;
  }
  function nameOf(kind, id) {
    var map = kind === "species" ? PG_DATA.species : PG_DATA.moves;
    return map[String(id)] || ("#" + id);
  }
  function startsJson(t) {
    return typeof t === "string" && t.trim().charAt(0) === "{";
  }

  // The game ships its art on the same origin: images/pokemon/<id>.png,
  // images/pokemon/shiny/<id>.png, images/items/<name>.png. If the editor is
  // injected somewhere else, fall back to the live site.
  var ASSET_BASE = location.protocol === "http:" || location.protocol === "https:"
    ? location.origin
    : "https://pokerogue.net";
  function spriteSheetUrl(id, shiny, ext) {
    return ASSET_BASE + "/images/pokemon/" + (shiny ? "shiny/" : "") + id + "." + ext;
  }
  function itemIconUrl(icon) {
    return ASSET_BASE + "/images/items/" + icon + ".png";
  }

  // <id>.png is not one picture — it is a Phaser atlas of every animation frame
  // (Bulbasaur alone is 102 small frames on a 181x181 sheet). So read <id>.json,
  // take frame 0, and crop it to exactly its own rect: background-size/position
  // percentages keep the crop pixel-exact, and the crop box is sized to the
  // frame so no neighbouring frame can leak in at the edge.
  //
  // Shiny tiers, per getSpriteId() in src/data/pokemon-species.ts:
  //   tier 1 -> images/pokemon/shiny/<id>.png
  //   tier 2 -> images/pokemon/variant/<id>_2.png if it exists, else the normal
  //             sheet recoloured with images/pokemon/variant/<id>.json["1"]
  //   tier 3 -> same with _3 / ["2"]
  // The palette keys match the *normal* sheet (87-89% of its pixels), not the
  // shiny one, so the recolour base is <id>.png.
  var atlasCache = {};
  var variantCache = {};
  var variantAtlasCache = {};

  function atlasFrom(j, url) {
    var t = j && j.textures && j.textures[0];
    if (!t || !t.frames || !t.frames.length) throw new Error("empty atlas");
    var f = t.frames[0].frame;
    return { url: url, x: f.x, y: f.y, w: f.w, h: f.h, W: t.size.w, H: t.size.h };
  }

  function getSpriteAtlas(id, shiny) {
    var key = (shiny ? "s" : "") + id;
    if (atlasCache[key]) return atlasCache[key];
    atlasCache[key] = fetch(spriteSheetUrl(id, shiny, "json"))
      .then(function (r) { if (!r.ok) throw new Error("no atlas"); return r.json(); })
      .then(function (j) { return atlasFrom(j, spriteSheetUrl(id, shiny, "png")); })
      .catch(function () { return null; });
    return atlasCache[key];
  }

  /** Dedicated variant art, e.g. images/pokemon/variant/1007-apex-build_2.png */
  function getVariantAtlas(id, tier) {
    var key = id + "_" + tier;
    if (variantAtlasCache[key]) return variantAtlasCache[key];
    var base = ASSET_BASE + "/images/pokemon/variant/" + key;
    variantAtlasCache[key] = fetch(base + ".json")
      .then(function (r) { if (!r.ok) throw new Error("no variant art"); return r.json(); })
      .then(function (j) { return atlasFrom(j, base + ".png"); })
      .catch(function () { return null; });
    return variantAtlasCache[key];
  }

  function getVariantMap(id, tier) {
    if (!variantCache[id]) {
      variantCache[id] = fetch(ASSET_BASE + "/images/pokemon/variant/" + id + ".json")
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    return variantCache[id].then(function (j) {
      var m = j && j[String(tier - 1)];
      return m || null;
    });
  }

  /** Atlas to draw + optional palette map. */
  function resolveSprite(id, tier) {
    if (tier === 0) {
      return getSpriteAtlas(id, false).then(function (a) { return a ? { atlas: a, map: null } : null; });
    }
    if (tier === 1) {
      return getSpriteAtlas(id, true).then(function (a) { return a ? { atlas: a, map: null } : null; });
    }
    return getVariantAtlas(id, tier).then(function (a) {
      if (a) return { atlas: a, map: null };
      return Promise.all([getSpriteAtlas(id, false), getVariantMap(id, tier)]).then(function (r) {
        if (r[0] && r[1]) return { atlas: r[0], map: r[1] };
        return getSpriteAtlas(id, true).then(function (sa) {
          return sa ? { atlas: sa, map: null } : null;
        });
      });
    });
  }

  function setSheetCrop(crop, atlas) {
    crop.style.backgroundImage = 'url("' + atlas.url + '")';
    crop.style.backgroundSize = (atlas.W / atlas.w) * 100 + "% " + (atlas.H / atlas.h) * 100 + "%";
    crop.style.backgroundPosition =
      (atlas.W === atlas.w ? 0 : (atlas.x / (atlas.w - atlas.W)) * 100) + "% " +
      (atlas.H === atlas.h ? 0 : (atlas.y / (atlas.h - atlas.H)) * 100) + "%";
  }

  /** Palette-swap the sheet's frame and return a data URL, or null. */
  function recolorFrame(atlas, map) {
    if (typeof window.CanvasRenderingContext2D === "undefined" || typeof Image === "undefined") {
      return Promise.resolve(null);
    }
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement("canvas");
          c.width = atlas.w;
          c.height = atlas.h;
          var ctx = c.getContext("2d");
          if (!ctx) { resolve(null); return; }
          ctx.drawImage(img, atlas.x, atlas.y, atlas.w, atlas.h, 0, 0, atlas.w, atlas.h);
          var data = ctx.getImageData(0, 0, atlas.w, atlas.h);
          var px = data.data;
          var lut = {};
          Object.keys(map).forEach(function (from) {
            var to = map[from];
            lut[parseInt(from, 16)] = [
              parseInt(to.slice(0, 2), 16),
              parseInt(to.slice(2, 4), 16),
              parseInt(to.slice(4, 6), 16)
            ];
          });
          for (var i = 0; i < px.length; i += 4) {
            if (!px[i + 3]) continue;
            var hit = lut[(px[i] << 16) | (px[i + 1] << 8) | px[i + 2]];
            if (hit) { px[i] = hit[0]; px[i + 1] = hit[1]; px[i + 2] = hit[2]; }
          }
          ctx.putImageData(data, 0, 0);
          resolve(c.toDataURL("image/png"));
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = atlas.url;
    });
  }

  /**
   * One sprite. `tier` 0 = normal, 1..3 = shiny tier. `size` must match the
   * CSS class width/height.
   */
  function spriteBox(id, cls, size, tier) {
    tier = tier || 0;
    var box = h("div", { class: cls + " pge-sheet-box", title: nameOf("species", id) });
    resolveSprite(id, tier).then(function (res) {
      if (!res) { box.classList.add("pge-sprite-off"); return; }
      var atlas = res.atlas;
      var k = Math.min(size / atlas.w, size / atlas.h);
      var crop = h("div", { class: "pge-sheet-crop" });
      crop.style.width = Math.floor(atlas.w * k) + "px";
      crop.style.height = Math.floor(atlas.h * k) + "px";

      if (!res.map) {
        setSheetCrop(crop, atlas);
        box.appendChild(crop);
        return;
      }
      recolorFrame(atlas, res.map).then(function (url) {
        if (url) {
          crop.style.backgroundImage = 'url("' + url + '")';
          crop.style.backgroundSize = "100% 100%";
        } else {
          setSheetCrop(crop, atlas); // no canvas — show the un-recoloured base
        }
        box.appendChild(crop);
      });
    });
    return box;
  }

  // ---------------------------------------------------------------------------
  // DOM helpers
  // ---------------------------------------------------------------------------
  function h(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === "class") n.className = v;
        else if (k === "text") n.textContent = v;
        else if (k === "html") n.innerHTML = v;
        else if (k === "style" && typeof v === "object") Object.assign(n.style, v);
        else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v);
        else if (k === "value" || k === "checked" || k === "disabled" || k === "type" || k === "selected") n[k] = v;
        else n.setAttribute(k, v);
      }
    }
    for (var i = 2; i < arguments.length; i++) append(n, arguments[i]);
    return n;
  }
  function append(n, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(n, x); }); return; }
    if (c.nodeType) n.appendChild(c);
    else n.appendChild(document.createTextNode(String(c)));
  }

  function field(label, input) {
    return h("label", { class: "pge-field" }, h("span", { class: "pge-lbl", text: label }), input);
  }
  function numField(label, val, on, min, max) {
    var i = h("input", { type: "number", class: "pge-in", value: val });
    if (min !== undefined) i.min = min;
    if (max !== undefined) i.max = max;
    i.addEventListener("change", function () {
      var n = clamp(parseInt(i.value, 10) || 0, min || 0, max);
      i.value = n;
      on(n);
    });
    return field(label, i);
  }
  function textField(label, val, on) {
    var i = h("input", { type: "text", class: "pge-in", value: val === undefined || val === null ? "" : val });
    i.addEventListener("change", function () { on(i.value); });
    return field(label, i);
  }
  function checkField(label, val, on) {
    var i = h("input", { type: "checkbox", checked: !!val });
    i.addEventListener("change", function () { on(i.checked); });
    return h("label", { class: "pge-check" }, i, h("span", { text: label }));
  }
  function selectField(label, options, val, on) {
    var s = h("select", { class: "pge-in" });
    options.forEach(function (o) {
      var opt = h("option", { value: o[0], text: o[1] });
      if (String(o[0]) === String(val)) opt.selected = true;
      s.appendChild(opt);
    });
    s.addEventListener("change", function () { on(s.value); });
    return field(label, s);
  }
  function button(label, on, cls) {
    var b = h("button", { class: "pge-btn " + (cls || ""), type: "button", text: label });
    b.addEventListener("click", on);
    return b;
  }
  function card(title) {
    var n = h("div", { class: "pge-card" }, h("div", { class: "pge-card-t", text: title }));
    for (var i = 1; i < arguments.length; i++) append(n, arguments[i]);
    return n;
  }
  function grid(children) { return h("div", { class: "pge-grid" }, children); }

  // Delayed hover tooltips (native title= is instant; this waits a beat).
  var tipEl = null;
  function ensureTip() {
    if (tipEl) return tipEl;
    tipEl = h("div", { id: "pge-tip" });
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function showTip(el, text) {
    var t = ensureTip();
    t.textContent = text;
    t.style.left = "0px"; t.style.top = "0px";
    t.classList.add("show");
    var r = el.getBoundingClientRect();
    var tr = t.getBoundingClientRect();
    var left = clamp(r.left, 8, Math.max(8, window.innerWidth - tr.width - 8));
    var top = r.bottom + 6;
    if (top + tr.height > window.innerHeight - 8) top = r.top - tr.height - 6;
    t.style.left = left + "px";
    t.style.top = Math.max(8, top) + "px";
  }
  function hideTip() { if (tipEl) tipEl.classList.remove("show"); }
  function withTip(el, text) {
    var timer = null;
    el.addEventListener("mouseenter", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { showTip(el, text); }, 900);
    });
    el.addEventListener("mouseleave", function () { clearTimeout(timer); hideTip(); });
    el.addEventListener("mousedown", function () { clearTimeout(timer); hideTip(); });
    return el;
  }

  // ---------------------------------------------------------------------------
  // Bitset helpers (attrs are stored as number | decimal string)
  // ---------------------------------------------------------------------------
  function bitOn(obj, key, bit) { return (toBig(obj[key]) & toBig(bit)) !== 0n; }
  function setBit(obj, key, bit, on) {
    var v = toBig(obj[key]);
    v = on ? (v | toBig(bit)) : (v & ~toBig(bit));
    obj[key] = jsonBig(v);
    mark("system");
  }

  // ---------------------------------------------------------------------------
  // Server API  (same calls the game makes)
  // ---------------------------------------------------------------------------
  function authCookie() {
    var parts = ("; " + document.cookie).split("; " + CFG.cookieName + "=");
    if (parts.length < 2) return "";
    var raw = parts[1].split(";")[0];
    try { return decodeURIComponent(raw); } catch (e) { return raw; }
  }

  async function api(path, method, body) {
    var headers = {
      "Authorization": authCookie(),
      "Content-Type": "application/json",
      "PKR-Client-Version": capturedVersion || CFG.clientVersion
    };
    var opts = { method: method || "GET", headers: headers, mode: "cors", cache: "no-store" };
    if (body !== undefined) opts.body = typeof body === "string" ? body : JSON.stringify(body);
    var r = await fetch(CFG.apiBase + path, opts);
    var text = await r.text();
    return { ok: r.ok, status: r.status, text: text };
  }

  async function getAccount() {
    var r = await api("/account/info");
    if (!r.ok) throw new Error("account/info " + r.status + " " + short(r.text));
    return JSON.parse(r.text);
  }

  async function getSystemData() {
    var r = await api("/savedata/system/get?clientSessionId=" + encodeURIComponent(state.clientId));
    if (r.ok && startsJson(r.text)) return JSON.parse(r.text);
    if (r.status === 404) return null;
    throw new Error("system/get " + r.status + " " + short(r.text));
  }

  async function getSessionData(slot) {
    var r = await api("/savedata/session/get?slot=" + slot + "&clientSessionId=" + encodeURIComponent(state.clientId));
    if (r.ok && startsJson(r.text) && !/save does not exist/i.test(r.text)) return JSON.parse(r.text);
    return null;
  }

  function short(t) { return (t || "").replace(/\s+/g, " ").slice(0, 120); }

  // ---------------------------------------------------------------------------
  // Live scene discovery (best effort — Phaser 4 exposes no global registry)
  // ---------------------------------------------------------------------------
  function looksLikeGame(o) {
    return !!o && typeof o === "object" && o.scene && Array.isArray(o.scene.scenes) && o.config;
  }
  function findGame() {
    try {
      if (window.Phaser) {
        var P = window.Phaser;
        if (P.GAMES && P.GAMES[0]) return P.GAMES[0];
      }
    } catch (e) { /* ignore */ }

    var keys = ["game", "phaserGame", "phaser", "__PHASER_GAME__", "__game", "gameInstance"];
    for (var i = 0; i < keys.length; i++) {
      try { if (looksLikeGame(window[keys[i]])) return window[keys[i]]; } catch (e) { /* ignore */ }
    }

    try {
      var names = Object.getOwnPropertyNames(window);
      for (var j = 0; j < names.length; j++) {
        try { if (looksLikeGame(window[names[j]])) return window[names[j]]; } catch (e) { /* ignore */ }
      }
    } catch (e) { /* ignore */ }

    try {
      var canvases = document.querySelectorAll("canvas");
      for (var c = 0; c < canvases.length; c++) {
        var cv = canvases[c];
        var props = ["game", "__game", "__phaser", "phaser"];
        for (var p = 0; p < props.length; p++) {
          if (looksLikeGame(cv[props[p]])) return cv[props[p]];
        }
      }
      var el = document.getElementById("app");
      if (el) {
        for (var q = 0; q < props.length; q++) {
          if (looksLikeGame(el[props[q]])) return el[props[q]];
        }
      }
    } catch (e) { /* ignore */ }
    return null;
  }
  function findBattleScene(game) {
    if (!game) return null;
    try {
      var scenes = (game.scene && game.scene.scenes) || [];
      for (var i = 0; i < scenes.length; i++) {
        var s = scenes[i];
        if (s && s.gameData && (s.currentBattle || s.arena)) return s;
      }
      var keys = game.scene && game.scene.keys;
      if (keys) {
        for (var k in keys) {
          var sc = keys[k];
          if (sc && sc.gameData) return sc;
        }
      }
    } catch (e) { /* ignore */ }
    return null;
  }
  function hookScene() {
    ctx.game = findGame();
    ctx.scene = findBattleScene(ctx.game);
    // Prefer the live game's own version string for the PKR-Client-Version header.
    try {
      var gv = (ctx.scene && ctx.scene.game && ctx.scene.game.config && ctx.scene.game.config.gameVersion) ||
        (ctx.game && ctx.game.config && ctx.game.config.gameVersion);
      if (typeof gv === "string" && /^\d+\.\d+\.\d+/.test(gv)) CFG.clientVersion = gv;
    } catch (e) { /* ignore */ }
    return !!ctx.scene;
  }

  // ---------------------------------------------------------------------------
  // Boot / load
  // ---------------------------------------------------------------------------
  async function boot() {
    hookScene();

    if (!authCookie()) {
      setStatus("Not logged in — no '" + CFG.cookieName + "' cookie found. Log in on pokerogue.net, then press Re-scan.", "warn");
      render();
      return;
    }

    setStatus("Loading server save…", "work");
    render();
    try {
      state.account = await getAccount();
      state.slot = Math.max(0, parseInt(state.account.lastSessionSlot, 10) || 0);
      state.system = await getSystemData();
      if (!state.system) throw new Error("No system save returned (new account or 404).");
      state.session = await getSessionData(state.slot);
      snapshot();
      setStatus(
        "Loaded " + (state.account.username || "account") +
        (state.session ? " — session slot " + state.slot : " — no active run") +
        (ctx.scene ? " — live scene hooked" : " — API mode"),
        "ok"
      );
    } catch (e) {
      setStatus("Load failed: " + e.message, "err");
    }
    render();
  }

  function snapshot() {
    state.snapshot.system = deepClone(state.system);
    state.snapshot.session = deepClone(state.session);
    state.dirty.system = false;
    state.dirty.session = false;
  }

  function revert() {
    if (!state.snapshot.system) { setStatus("No snapshot captured yet.", "warn"); return; }
    state.system = deepClone(state.snapshot.system);
    state.session = deepClone(state.snapshot.session);
    state.dirty.system = false;
    state.dirty.session = false;
    setStatus("Reverted to the snapshot captured at load.", "ok");
    render();
  }

  // ---------------------------------------------------------------------------
  // Sync
  // ---------------------------------------------------------------------------
  function pushSystemToScene() {
    var gd = ctx.scene.gameData;
    var sys = deepClone(state.system);
    var dex = sys.dexData || {};
    for (var k in dex) {
      if (!Object.prototype.hasOwnProperty.call(dex, k)) continue;
      var e = dex[k] || {};
      e.seenAttr = toBig(e.seenAttr);
      e.caughtAttr = toBig(e.caughtAttr);
      // ensure every starter has a dex entry (client validation requirement)
      if (!dex[k]) dex[k] = e;
    }
    gd.dexData = dex;
    gd.starterData = sys.starterData;
    gd.gameStats = sys.gameStats;
    gd.unlocks = sys.unlocks;
    gd.achvUnlocks = sys.achvUnlocks;
    gd.voucherUnlocks = sys.voucherUnlocks;
    gd.voucherCounts = sys.voucherCounts;
    gd.eggs = sys.eggs;
    gd.eggPity = sys.eggPity;
    gd.unlockPity = sys.unlockPity;
  }

  async function saveAndSync() {
    if (state.busy) return;
    if (!state.system) { setStatus("No system data loaded.", "warn"); return; }
    state.busy = true;
    setStatus("Saving…", "work");
    render();

    var usedEngine = false;
    try {
      // Session edits can only be applied safely through the API (the engine
      // rebuilds session data from the live scene, ignoring our JSON edits).
      if (ctx.scene && ctx.scene.gameData && typeof ctx.scene.gameData.saveAll === "function" && !state.dirty.session) {
        try {
          pushSystemToScene();
          var ok = await ctx.scene.gameData.saveAll(true, true);
          usedEngine = true;
          setStatus(ok ? "Saved through the game engine (saveAll)." : "Engine save returned false — check the console.", ok ? "ok" : "warn");
        } catch (e) {
          console.warn("[PGE] engine save failed, falling back to API:", e);
          usedEngine = false;
        }
      }

      if (!usedEngine) {
        var res;
        if (state.session) {
          res = await api("/savedata/updateall", "POST", {
            system: state.system,
            session: state.session,
            sessionSlotId: state.slot,
            clientSessionId: state.clientId
          });
        } else {
          res = await api("/savedata/system/update?clientSessionId=" + encodeURIComponent(state.clientId), "POST", state.system);
        }
        var body = (res.text || "").trim();
        if (res.ok && !body) {
          setStatus("Server accepted the save (HTTP " + res.status + ").", "ok");
        } else if (res.ok) {
          setStatus("Server said: " + short(body), "warn");
        } else {
          setStatus("Server rejected (" + res.status + "): " + short(body), "err");
        }
      }

      state.dirty.system = false;
      state.dirty.session = false;
      render();

      // Ask the server whether it considers the system data valid.
      await verifyServer(true);
    } catch (e) {
      setStatus("Sync error: " + e.message, "err");
    }
    state.busy = false;
    render();
  }

  async function verifyServer(silent) {
    try {
      var r = await api("/savedata/system/verify?clientSessionId=" + encodeURIComponent(state.clientId));
      if (!r.ok) {
        if (!silent) setStatus("Verify failed (HTTP " + r.status + ").", "err");
        return;
      }
      var j = JSON.parse(r.text);
      state.serverVerification = { valid: !!j.valid, systemData: j.systemData || null, at: Date.now() };
      if (j.valid) {
        if (!silent) setStatus("Server verify: system data is VALID.", "ok");
      } else {
        setStatus("Server verify: INVALID — the server returned its own authoritative copy. Use Raw JSON → Load server version.", "err");
      }
      render();
    } catch (e) {
      if (!silent) setStatus("Verify error: " + e.message, "err");
    }
  }

  function loadServerVersion() {
    if (!state.serverVerification || !state.serverVerification.systemData) return;
    state.system = deepClone(state.serverVerification.systemData);
    state.dirty.system = true;
    setStatus("Loaded the server's authoritative system data into the editor.", "warn");
    render();
  }

  // ---------------------------------------------------------------------------
  // Preset operations
  // ---------------------------------------------------------------------------
  function findRibbonsShape() {
    var dex = state.system.dexData || {};
    for (var k in dex) {
      if (dex[k] && dex[k].ribbons) return deepClone(dex[k].ribbons);
    }
    return { payload: 0 };
  }

  function unlockAllStarters(candy) {
    if (!state.system) return;
    var sys = state.system;
    sys.dexData = sys.dexData || {};
    sys.starterData = sys.starterData || {};
    var ribbons = findRibbonsShape();

    Object.keys(sys.dexData).forEach(function (k) {
      var e = sys.dexData[k] || {};
      e.seenAttr = ALL_SHINY;
      e.caughtAttr = ALL_SHINY;
      e.natureAttr = CFG.allNatures;
      e.ivs = [31, 31, 31, 31, 31, 31];
      e.seenCount = Math.max(1, parseInt(e.seenCount, 10) || 0);
      e.caughtCount = Math.max(1, parseInt(e.caughtCount, 10) || 0);
      e.hatchedCount = Math.max(1, parseInt(e.hatchedCount, 10) || 0);
      if (!e.ribbons) e.ribbons = deepClone(ribbons);
      sys.dexData[k] = e;
    });

    Object.keys(sys.starterData).forEach(function (k) {
      var s = sys.starterData[k] || {};
      if (s.moveset === undefined) s.moveset = null;
      s.eggMoves = 15; // all four egg moves
      s.candyCount = clamp(parseInt(candy, 10) || 0, 0, CFG.maxCandy);
      s.friendship = 255;
      s.abilityAttr = 7; // ability 1 + 2 + hidden
      s.passiveAttr = 1;
      s.valueReduction = CFG.valueReductionMax;
      s.classicWinCount = Math.max(0, parseInt(s.classicWinCount, 10) || 0);
      s.pity = s.pity || [0, 0];
      sys.starterData[k] = s;
    });

    // Fill any dex entries that do not exist yet so validation can never trip.
    Object.keys(sys.starterData).forEach(function (k) {
      if (!sys.dexData[k]) {
        sys.dexData[k] = {
          seenAttr: ALL_SHINY, caughtAttr: ALL_SHINY, natureAttr: CFG.allNatures,
          seenCount: 1, caughtCount: 1, hatchedCount: 1,
          ivs: [31, 31, 31, 31, 31, 31], ribbons: deepClone(ribbons)
        };
      }
    });

    mark("system");
    setStatus("Unlocked " + Object.keys(sys.dexData).length + " species and " + Object.keys(sys.starterData).length + " starters.", "ok");
    render();
  }

  function unlockModesAndAchv() {
    if (!state.system) return;
    var sys = state.system;
    sys.unlocks = sys.unlocks || {};
    [0, 1, 2, 3].forEach(function (i) { sys.unlocks[i] = true; }); // ENDLESS, MINI_BLACK_HOLE, SPLICED, EVIOLITE
    sys.achvUnlocks = sys.achvUnlocks || {};
    var t = Date.now();
    PG_DATA.achv.forEach(function (a) { sys.achvUnlocks[a.k] = t; });
    mark("system");
    setStatus("Unlocked all modes and " + PG_DATA.achv.length + " achievement keys.", "ok");
    render();
  }

  function hatchAllEggs() {
    if (!state.system) return;
    var eggs = state.system.eggs || [];
    eggs.forEach(function (e) { e.hatchWaves = 1; });
    mark("system");
    setStatus("Set " + eggs.length + " egg(s) to 1 wave remaining.", "ok");
    render();
  }

  /**
   * Rebuild system data to look like a brand-new account: default starters
   * only, no achievements/unlocks/vouchers/eggs/stats. Identity fields are kept.
   */
  function cleanSlate() {
    if (!state.system) return;
    var sys = state.system;
    var ribbons = findRibbonsShape();
    var defaults = PG_DATA.defaultStarters || [];

    var blankDex = function (iv) {
      return {
        seenAttr: 0, caughtAttr: 0, natureAttr: 0, seenCount: 0, caughtCount: 0,
        hatchedCount: 0, ivs: [iv, iv, iv, iv, iv, iv], ribbons: deepClone(ribbons)
      };
    };
    var blankStarter = function () {
      return {
        moveset: null, eggMoves: 0, candyCount: 0, friendship: 0, abilityAttr: 0,
        passiveAttr: 0, valueReduction: 0, classicWinCount: 0, pity: [0, 0]
      };
    };

    var dex = {};
    // Seed every known species, like initDexData() does, then keep any extras.
    Object.keys(PG_DATA.species || {}).forEach(function (k) { dex[k] = blankDex(0); });
    Object.keys(sys.dexData || {}).forEach(function (k) { if (!dex[k]) dex[k] = blankDex(0); });
    var starter = {};
    Object.keys(sys.starterData || {}).forEach(function (k) { starter[k] = blankStarter(); });

    defaults.forEach(function (id) {
      var key = String(id);
      if (!dex[key]) dex[key] = blankDex(15);
      var e = dex[key];
      e.seenAttr = BASE_ATTR;
      e.caughtAttr = BASE_ATTR;
      e.natureAttr = 1 << 1; // Hardy — a neutral nature, matching a fresh save's shape
      e.ivs = [15, 15, 15, 15, 15, 15];
      e.seenCount = 0; e.caughtCount = 0; e.hatchedCount = 0;

      if (!starter[key]) starter[key] = blankStarter();
      starter[key].abilityAttr = 1; // ABILITY_1, as initStarterData does
    });

    sys.dexData = dex;
    sys.starterData = starter;
    // A fresh save still carries every GameStats key (see GameStats in
    // src/system/game-stats.ts). An empty object makes the server reject the
    // sync with "no playtime found".
    var stats = {};
    STAT_FIELDS.forEach(function (k) { stats[k] = 0; });
    sys.gameStats = stats;
    sys.unlocks = {};
    sys.achvUnlocks = {};
    sys.voucherUnlocks = {};
    sys.voucherCounts = { "0": 0, "1": 0, "2": 0, "3": 0 };
    sys.eggs = [];
    sys.eggPity = [0, 0];
    sys.unlockPity = [0, 0];
    sys.timestamp = Date.now();
    // trainerId / secretId / gender / gameVersion / appliedMigrators are kept.

    mark("system");
    setStatus("Clean slate applied in memory (" + defaults.length + " default starters). Save & Sync to commit; Revert to snapshot undoes it.", "warn");
    render();
  }

  // ---------------------------------------------------------------------------
  // Mark / status
  // ---------------------------------------------------------------------------
  function mark(which) {
    state.dirty[which] = true;
    updateDirtyBadge();
  }
  function setStatus(msg, kind) {
    state.status = { msg: msg, kind: kind || "" };
    if (ui.status) {
      ui.status.textContent = msg;
      ui.status.className = "pge-status " + (kind || "");
    }
  }
  function updateDirtyBadge() {
    if (!ui.dirty) return;
    var any = state.dirty.system || state.dirty.session;
    ui.dirty.textContent = any ? "● unsaved" : "saved";
    ui.dirty.className = "pge-dirty" + (any ? " on" : "");
  }

  // ---------------------------------------------------------------------------
  // UI construction
  // ---------------------------------------------------------------------------
  var TABS = [
    ["presets", "Presets"],
    ["dex", "Dex / Starters"],
    ["items", "Vouchers / Eggs / Stats"],
    ["achv", "Achievements"],
    ["run", "Live Run"]
  ];

  function injectCss() {
    if (document.getElementById("pge-css")) return;
    var css = "" +
      "#pge-panel{position:fixed;top:60px;left:60px;width:560px;max-width:calc(100vw - 20px);max-height:84vh;z-index:999999;" +
      "display:flex;flex-direction:column;background:#14161c;color:#e7e9ee;border:1px solid #2c3040;border-radius:10px;" +
      "box-shadow:0 18px 60px rgba(0,0,0,.6);font:12px/1.45 ui-monospace,Consolas,Menlo,monospace;overflow:hidden}" +
      "#pge-panel.pge-hidden{display:none}" +
      "#pge-panel.pge-collapsed .pge-tabs,#pge-panel.pge-collapsed .pge-body{display:none}" +
      ".pge-header{padding:8px 10px 6px;background:linear-gradient(180deg,#1d2130,#171a23);cursor:move;user-select:none;border-bottom:1px solid #2c3040}" +
      ".pge-title{display:flex;align-items:center;gap:8px;font-weight:700;letter-spacing:.3px}" +
      ".pge-title .pge-logo{color:#ff5a6e}.pge-title .pge-v{color:#7d8599;font-weight:400}" +
      ".pge-title .pge-spacer{flex:1}" +
      ".pge-hbtn{background:#232838;border:1px solid #333a4e;color:#cfd4e2;border-radius:6px;padding:1px 7px;cursor:pointer;font:inherit}" +
      ".pge-hbtn:hover{background:#2c3346}" +
      ".pge-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}" +
      ".pge-btn{background:#262c3d;border:1px solid #3a4258;color:#dde2ee;border-radius:6px;padding:4px 9px;cursor:pointer;font:inherit}" +
      ".pge-btn:hover{background:#313951}" +
      ".pge-btn.primary{background:#2f6bff;border-color:#2f6bff;color:#fff}.pge-btn.primary:hover{background:#3f79ff}" +
      ".pge-btn.warn{background:#5a3a12;border-color:#7a521c;color:#ffd88a}" +
      ".pge-btn:disabled{opacity:.45;cursor:not-allowed}" +
      ".pge-status{margin-top:7px;padding:5px 7px;border-radius:6px;background:#1b1f2b;border:1px solid #2b3245;color:#9aa3b8;min-height:18px}" +
      ".pge-status.ok{color:#7ee0a0;border-color:#245c3c;background:#132219}" +
      ".pge-status.warn{color:#ffd88a;border-color:#5c4a1e;background:#221d0f}" +
      ".pge-status.err{color:#ff9aa6;border-color:#5c2430;background:#221012}" +
      ".pge-status.work{color:#8fbcff;border-color:#24406b;background:#101827}" +
      ".pge-dirty{font-size:11px;color:#5f6779;margin-left:6px}.pge-dirty.on{color:#ffd88a}" +
      ".pge-tabs{display:flex;flex-wrap:wrap;gap:2px;padding:0 4px;background:#101219;border-bottom:1px solid #2c3040}" +
      ".pge-tab{background:none;border:none;color:#8a92a8;padding:7px 6px;cursor:pointer;font:inherit;font-size:11px;border-bottom:2px solid transparent;white-space:nowrap}" +
      ".pge-tab:hover{color:#c9d0e2}.pge-tab.active{color:#fff;border-bottom-color:#2f6bff}" +
      ".pge-body{padding:10px;overflow-y:auto;overflow-x:hidden}" +
      ".pge-card{border:1px solid #2b3245;border-radius:8px;padding:9px;margin-bottom:9px;background:#171b25}" +
      ".pge-card-t{font-weight:700;color:#cfd6ea;margin-bottom:7px}" +
      ".pge-note{color:#8a92a8;margin:4px 0 8px;font-size:11px}" +
      ".pge-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}" +
      ".pge-field{display:flex;align-items:center;gap:6px;min-width:0}" +
      ".pge-lbl{color:#9aa3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0}" +
      ".pge-field>.pge-in{flex:0 0 96px;width:96px}" +
      ".pge-in{box-sizing:border-box;background:#0e1118;border:1px solid #333a4e;color:#e7e9ee;border-radius:5px;padding:3px 6px;font:inherit;min-width:0;width:110px;max-width:100%}" +
      ".pge-in:focus{outline:1px solid #2f6bff;border-color:#2f6bff}" +
      ".pge-check{display:inline-flex;align-items:center;gap:5px;margin:2px 10px 2px 0;color:#c3cadb;cursor:pointer}" +
      ".pge-dex-bar{display:flex;gap:6px;margin-bottom:7px}" +
      ".pge-dex-bar .pge-in{flex:1;width:auto}" +
      ".pge-dex-cols{display:flex;gap:8px;min-height:260px}" +
      ".pge-dex-list{width:180px;max-height:420px;overflow:auto;border:1px solid #262c3d;border-radius:6px;background:#0f1219}" +
      ".pge-sp{display:flex;gap:6px;width:100%;text-align:left;background:none;border:none;border-bottom:1px solid #1b2030;color:#c3cadb;padding:4px 6px;cursor:pointer;font:inherit}" +
      ".pge-sp:hover{background:#1a2030}.pge-sp.active{background:#20304f;color:#fff}" +
      ".pge-sp-id{color:#6f7a96;width:46px;flex:none}.pge-sp-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".pge-dex-edit{flex:1;min-width:0;overflow:auto;max-height:420px;padding-right:2px}" +
      ".pge-sec{font-weight:700;color:#aab4cc;margin:9px 0 5px;border-top:1px solid #232838;padding-top:7px}" +
      ".pge-chips{display:flex;flex-wrap:wrap;gap:2px}" +
      ".pge-chip{background:#1d2333;border:1px solid #2f374d;border-radius:12px;padding:1px 8px;cursor:pointer;color:#9aa3b8;font:inherit;margin:1px}" +
      ".pge-chip.on{background:#243a63;border-color:#2f6bff;color:#dbe6ff}" +
      ".pge-party{border:1px solid #2b3245;border-radius:8px;padding:8px;margin-bottom:8px;background:#151924}" +
      ".pge-party-h{display:flex;align-items:center;gap:8px;margin-bottom:6px;color:#dfe5f5;font-weight:700}" +
      ".pge-move{display:flex;gap:5px;align-items:center;margin:3px 0}" +
      ".pge-move .pge-in{width:74px}.pge-move .pge-name{color:#8a92a8;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".pge-mods{display:flex;flex-direction:column;gap:4px}" +
      ".pge-mod{display:flex;gap:6px;align-items:center}" +
      ".pge-mod .pge-in{width:190px}.pge-mod .pge-in.n{width:64px}" +
      ".pge-rowbtns{display:flex;gap:6px;margin:6px 0;flex-wrap:wrap;align-items:center}" +
      ".pge-empty{color:#7d8599;padding:10px;text-align:center}" +
      ".pge-achv-list{max-height:380px;overflow-y:auto;border:1px solid #262c3d;border-radius:6px;background:#0f1219}" +
      ".pge-achv{display:flex;gap:7px;align-items:flex-start;border-bottom:1px solid #1b2030;padding:6px 7px}" +
      ".pge-achv:last-child{border-bottom:none}" +
      ".pge-achv-icon{width:24px;height:24px;flex:none;margin-top:1px;object-fit:contain;image-rendering:pixelated;background:#0b0e14;border:1px solid #232a3a;border-radius:5px;padding:1px}" +
      ".pge-achv-icon.pge-sprite-off{opacity:.15}" +
      ".pge-achv .pge-check{margin:1px 0 0;flex:none}" +
      ".pge-achv-txt{flex:1;min-width:0}" +
      ".pge-achv-name{color:#dfe5f5}" +
      ".pge-achv-desc{color:#8a92a8;font-size:11px;margin-top:2px}" +
      ".pge-achv-key{color:#5f6779;font-size:10px;flex:0 0 96px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right}" +
      ".pge-sp-head{display:flex;align-items:center;gap:10px;margin-bottom:8px}" +
      ".pge-sheet-box{display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;flex:none}" +
      ".pge-sheet-crop{flex:none;background-repeat:no-repeat;image-rendering:pixelated}" +
      ".pge-sprite{width:96px;height:96px;border:1px solid #2b3245;border-radius:8px;background:radial-gradient(circle at 50% 60%,#1c2733,#0d1017 72%)}" +
      ".pge-sprite-sm{width:52px;height:52px;border:1px solid #2b3245;border-radius:8px;background:#0d1017}" +
      ".pge-sprite-off{opacity:.15}" +
      ".pge-sp-meta{flex:1;min-width:0}" +
      ".pge-sp-name{color:#eef2fb;font-weight:700;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".pge-sp-sub{color:#8a92a8;font-size:11px;margin-top:2px}" +
      ".pge-vrow-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}" +
      ".pge-vrow{display:flex;align-items:center;gap:7px;padding:4px 6px;border:1px solid #232a3a;border-radius:6px;background:#101319;min-width:0}" +
      ".pge-vicon{width:26px;height:26px;flex:none;image-rendering:pixelated;object-fit:contain}" +
      ".pge-vname{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#cfd6ea}" +
      ".pge-vrow .pge-in{flex:0 0 72px;width:72px}" +
      ".pge-micro{width:34px;height:34px;flex:none;object-fit:contain}" +
      "#pge-tip{position:fixed;z-index:1000000;max-width:270px;background:#0b0e14;border:1px solid #3a4258;color:#cfd6ea;padding:7px 9px;border-radius:7px;font:11px/1.45 ui-monospace,Consolas,monospace;pointer-events:none;opacity:0;transition:opacity .12s;box-shadow:0 10px 30px rgba(0,0,0,.55)}" +
      "#pge-tip.show{opacity:1}";

    var style = document.createElement("style");
    style.id = "pge-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  function buildPanel() {
    injectCss();

    var panel = h("div", { id: "pge-panel" });

    // header
    var dirty = h("span", { class: "pge-dirty", text: "saved" });
    var title = h("div", { class: "pge-title" },
      h("span", { class: "pge-logo", text: "◈" }),
      h("span", { text: "PokéRogue Online Editor" }),
      h("span", { class: "pge-v", text: "v" + CFG.uiVersion }),
      dirty,
      h("span", { class: "pge-spacer" }),
      h("button", { class: "pge-hbtn", type: "button", title: "Collapse", text: "—", onclick: function () { panel.classList.toggle("pge-collapsed"); } }),
      h("button", { class: "pge-hbtn", type: "button", title: "Hide (Insert / ~)", text: "×", onclick: function () { panel.classList.add("pge-hidden"); } })
    );

    var actions = h("div", { class: "pge-actions" },
      withTip(button("Re-scan memory", function () {
        hookScene();
        setStatus(ctx.scene ? "Live scene hooked." : "No live scene found — API mode.", ctx.scene ? "ok" : "warn");
        render();
      }), "Try to locate the live Phaser game/scene and hook it. If it can't (normal on Phaser 4), the editor keeps using the server API."),
      withTip(button("Save & Sync", saveAndSync, "primary"),
        "Serialize the edited system/session data and send it through the game's own /savedata endpoint. Then reload the page so the client reads it. Don't spam this — the server rate-limits."),
      withTip(button("Verify on server", function () { verifyServer(false); }),
        "Ask /savedata/system/verify whether the server accepts the current system data. If it says invalid, it returns its own copy."),
      withTip(button("Revert to snapshot", revert, "warn"),
        "Restore the exact system + session data captured when the editor first loaded. Nothing is sent until you press Save & Sync.")
    );

    var status = h("div", { class: "pge-status", text: state.status.msg });
    status.className = "pge-status " + state.status.kind;

    var header = h("div", { class: "pge-header" }, title, actions, status);

    var tabs = h("div", { class: "pge-tabs" });
    TABS.forEach(function (t) {
      var b = h("button", { class: "pge-tab" + (state.tab === t[0] ? " active" : ""), type: "button", text: t[1] });
      b.addEventListener("click", function () { state.tab = t[0]; render(); });
      tabs.appendChild(b);
    });

    var body = h("div", { class: "pge-body" });

    panel.appendChild(header);
    panel.appendChild(tabs);
    panel.appendChild(body);
    document.body.appendChild(panel);

    ui.panel = panel;
    ui.header = header;
    ui.tabs = tabs;
    ui.body = body;
    ui.status = status;
    ui.dirty = dirty;

    makeDraggable(panel, header);
  }

  function makeDraggable(panel, handle) {
    var sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
    handle.addEventListener("mousedown", function (e) {
      if (e.target.closest("button")) return;
      drag = true;
      sx = e.clientX; sy = e.clientY;
      var r = panel.getBoundingClientRect();
      ox = r.left; oy = r.top;
      e.preventDefault();
    });
    window.addEventListener("mousemove", function (e) {
      if (!drag) return;
      panel.style.left = clamp(ox + (e.clientX - sx), 0, window.innerWidth - 80) + "px";
      panel.style.top = clamp(oy + (e.clientY - sy), 0, window.innerHeight - 40) + "px";
    });
    window.addEventListener("mouseup", function () { drag = false; });
  }

  function render() {
    if (!ui.panel) return;
    // tabs
    Array.prototype.forEach.call(ui.tabs.children, function (b, i) {
      b.classList.toggle("active", TABS[i][0] === state.tab);
    });
    // status
    ui.status.textContent = state.status.msg;
    ui.status.className = "pge-status " + state.status.kind;
    updateDirtyBadge();
    // body
    ui.body.innerHTML = "";
    var node;
    try {
      if (state.tab === "presets") node = renderPresets();
      else if (state.tab === "dex") node = renderDexTab();
      else if (state.tab === "items") node = renderItemsTab();
      else if (state.tab === "achv") node = renderAchievementsTab();
      else node = renderRunTab();
    } catch (e) {
      console.error("[PGE] render error", e);
      node = h("div", { class: "pge-note", text: "Render error: " + e.message });
    }
    ui.body.appendChild(node);
  }

  // ---------------------------------------------------------------------------
  // Tab: Presets
  // ---------------------------------------------------------------------------
  function renderPresets() {
    if (!state.system) return h("div", { class: "pge-empty", text: "No system data loaded. Log in and press Re-scan." });

    var wrap = h("div");
    wrap.appendChild(h("div", { class: "pge-note", text: "Presets edit the loaded copy. Press 'Save & Sync', then reload the page so the client reads the new data. The server validates system data — if it disagrees, 'Verify on server' will tell you." }));

    var candy = h("input", { type: "number", class: "pge-in", value: 999, min: 0, max: CFG.maxCandy });
    wrap.appendChild(card("Unlock all starters (maxed)",
      h("div", { class: "pge-note", text: "Every species: caught/seen, all IVs 31, all natures, all abilities + passive, 4 egg moves, max cost reduction, shiny tiers 1–3." }),
      h("div", { class: "pge-rowbtns" },
        h("label", { class: "pge-field" }, h("span", { class: "pge-lbl", text: "Candy each" }), candy),
        button("Unlock everything", function () { unlockAllStarters(candy.value); }, "primary")
      )
    ));

    wrap.appendChild(card("Modes & achievements",
      h("div", { class: "pge-note", text: "Unlocks Endless, Spliced Endless, the Mini Black Hole and Eviolite unlocks, plus every achievement key." }),
      button("Unlock all modes + achievements", unlockModesAndAchv)
    ));

    wrap.appendChild(card("Eggs",
      h("div", { class: "pge-note", text: "Sets every current egg to 1 wave remaining so it hatches on the next wave clear." }),
      button("Hatch all eggs", hatchAllEggs)
    ));

    // Clean slate (two-step confirm so it is hard to hit by accident)
    var armed = false;
    var resetBtn = button("Reset to clean slate", function () {
      if (!armed) {
        armed = true;
        resetBtn.textContent = "Click again to confirm reset";
        resetBtn.classList.add("warn");
        setStatus("Clean slate armed — click again within 5 seconds.", "warn");
        setTimeout(function () {
          if (!armed) return;
          armed = false;
          if (resetBtn.isConnected) {
            resetBtn.textContent = "Reset to clean slate";
            resetBtn.classList.remove("warn");
          }
        }, 5000);
        return;
      }
      armed = false;
      cleanSlate();
    }, "warn");
    withTip(resetBtn, "Wipe the loaded copy back to a new-account state: default starters only, no achievements, unlocks, vouchers, eggs or stats. Keeps your trainer id. Edits memory only — Save & Sync to commit, Revert to undo.");

    wrap.appendChild(card("Clean slate",
      h("div", { class: "pge-note", text: "Fresh-account state: default starters only. Nothing is sent until you press Save & Sync, and Revert to snapshot can undo it." }),
      resetBtn
    ));

    wrap.appendChild(card("Server check",
      h("div", { class: "pge-note", text: "After syncing, ask the server whether it accepts the system data. If invalid, you can pull the authoritative copy back into the editor." }),
      h("div", { class: "pge-rowbtns" },
        button("Verify on server", function () { verifyServer(false); }),
        button("Load server version", loadServerVersion, "warn")
      )
    ));
    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Tab: Dex / Starters
  // ---------------------------------------------------------------------------
  function renderDexTab() {
    if (!state.system) return h("div", { class: "pge-empty", text: "No system data loaded." });

    var left = h("div", { class: "pge-dex-list" });
    var right = h("div", { class: "pge-dex-edit" });
    var search = h("input", { type: "search", class: "pge-in", placeholder: "Search name or Dex ID…" });
    search.value = state.speciesFilter;

    function fillList() {
      left.innerHTML = "";
      var ids = Object.keys(state.system.dexData || {}).map(Number).sort(function (a, b) { return a - b; });
      var f = state.speciesFilter.trim().toLowerCase();
      var shown = 0, total = 0;
      ids.forEach(function (id) {
        var nm = nameOf("species", id);
        if (f && String(id) !== f && nm.toLowerCase().indexOf(f) < 0) return;
        total++;
        if (shown >= 400) return;
        shown++;
        var b = h("button", { class: "pge-sp" + (id === state.speciesId ? " active" : ""), type: "button" },
          h("span", { class: "pge-sp-id", text: "#" + id }),
          h("span", { class: "pge-sp-nm", text: nm })
        );
        b.addEventListener("click", function () { state.speciesId = id; render(); });
        left.appendChild(b);
      });
      if (total > shown) left.appendChild(h("div", { class: "pge-note", text: "Showing first " + shown + " of " + total + " — refine the search." }));
      if (total === 0) left.appendChild(h("div", { class: "pge-empty", text: "No match." }));
    }

    search.addEventListener("input", function () { state.speciesFilter = search.value; fillList(); });

    fillList();
    right.appendChild(renderSpeciesEditor());

    return h("div", null,
      h("div", { class: "pge-dex-bar" }, search),
      h("div", { class: "pge-dex-cols" }, left, right)
    );
  }

  function ensureDex(id) {
    var dex = state.system.dexData = state.system.dexData || {};
    if (!dex[id]) {
      dex[id] = {
        seenAttr: 0, caughtAttr: 0, natureAttr: 0, seenCount: 0, caughtCount: 0,
        hatchedCount: 0, ivs: [0, 0, 0, 0, 0, 0], ribbons: findRibbonsShape()
      };
    }
    var e = dex[id];
    if (!Array.isArray(e.ivs)) e.ivs = [0, 0, 0, 0, 0, 0];
    while (e.ivs.length < 6) e.ivs.push(0);
    return e;
  }

  function shinyTier(e) {
    var v = toBig(e.caughtAttr);
    if ((v & 2n) === 0n) return 0;
    if ((v & 64n) !== 0n) return 3;
    if ((v & 32n) !== 0n) return 2;
    return 1;
  }
  function setShinyTier(e, tier) {
    var v = toBig(e.caughtAttr);
    v = v & ~(2n | 32n | 64n);
    if (tier === 0) {
      v = v | 1n;
    } else {
      v = v | 2n;
      if (tier === 1) v = v | 16n;
      if (tier === 2) v = v | 32n;
      if (tier === 3) v = v | 64n;
    }
    e.caughtAttr = jsonBig(v);
    mark("system");
  }

  function renderSpeciesEditor() {
    var id = state.speciesId;
    var e = ensureDex(id);
    var st = (state.system.starterData || {})[id];
    var wrap = h("div");

    // sprite preview — updates every time you pick a species in the list
    var caught = toBig(e.caughtAttr) !== 0n;
    var seen = toBig(e.seenAttr) !== 0n;
    var tier = shinyTier(e);
    wrap.appendChild(h("div", { class: "pge-sp-head" },
      spriteBox(id, "pge-sprite", 96, tier),
      h("div", { class: "pge-sp-meta" },
        h("div", { class: "pge-sp-name", text: nameOf("species", id) }),
        h("div", { class: "pge-sp-sub", text: "Dex #" + id + (tier ? " · shiny tier " + tier : " · normal") }),
        h("div", { class: "pge-sp-sub", text: caught ? "Caught" : seen ? "Seen only" : "Not seen" })
      )
    ));

    // ownership
    var own = h("div", null,
      checkField("Caught", caught, function (on) {
        e.caughtAttr = on ? BASE_ATTR : 0;
        e.caughtCount = on ? Math.max(1, e.caughtCount || 0) : 0;
        mark("system"); render();
      }),
      checkField("Seen", seen, function (on) {
        e.seenAttr = on ? BASE_ATTR : 0;
        e.seenCount = on ? Math.max(1, e.seenCount || 0) : 0;
        mark("system"); render();
      }),
      checkField("Male", bitOn(e, "caughtAttr", 4), function (on) { setBit(e, "caughtAttr", 4, on); setBit(e, "seenAttr", 4, on); render(); }),
      checkField("Female", bitOn(e, "caughtAttr", 8), function (on) { setBit(e, "caughtAttr", 8, on); setBit(e, "seenAttr", 8, on); render(); })
    );

    var tierSel = selectField("Shiny tier", [[0, "None"], [1, "Tier 1"], [2, "Tier 2"], [3, "Tier 3"]], shinyTier(e), function (v) {
      setShinyTier(e, parseInt(v, 10));
      render();
    });
    var allShiny = button("Own all tiers", function () { e.caughtAttr = ALL_SHINY; mark("system"); render(); });

    wrap.appendChild(card("Ownership", h("div", null, own, h("div", { class: "pge-grid" }, tierSel, h("div", { class: "pge-rowbtns" }, allShiny)))));

    // IVs
    var ivGrid = grid(e.ivs.map(function (v, i) {
      return numField(["HP", "Atk", "Def", "SpA", "SpD", "Spe"][i], v, function (n) { e.ivs[i] = clamp(n, 0, 31); mark("system"); }, 0, 31);
    }));
    wrap.appendChild(card("IVs", ivGrid));

    // Natures
    var natureChips = h("div", { class: "pge-chips" });
    NATURES.forEach(function (nm, i) {
      var bit = 1 << (i + 1);
      var on = bitOn(e, "natureAttr", bit);
      var c = h("button", { class: "pge-chip" + (on ? " on" : ""), type: "button", text: nm });
      c.addEventListener("click", function () {
        e.natureAttr = bitOn(e, "natureAttr", bit) ? (e.natureAttr & ~bit) : (e.natureAttr | bit);
        mark("system"); render();
      });
      natureChips.appendChild(c);
    });
    wrap.appendChild(card("Natures",
      h("div", { class: "pge-rowbtns" },
        button("All", function () { e.natureAttr = CFG.allNatures; mark("system"); render(); }),
        button("None", function () { e.natureAttr = 0; mark("system"); render(); })
      ),
      natureChips
    ));

    // Starter data
    if (st) {
      var abilityBoxes = h("div", null);
      Object.keys(ABILITY_BITS).forEach(function (nm) {
        var bit = ABILITY_BITS[nm];
        abilityBoxes.appendChild(checkField(nm, bitOn(st, "abilityAttr", bit), function (on) { setBit(st, "abilityAttr", bit, on); }));
      });

      var eggBoxes = h("div", null);
      [0, 1, 2, 3].forEach(function (i) {
        var bit = 1 << i;
        eggBoxes.appendChild(checkField("Egg move " + (i + 1), bitOn(st, "eggMoves", bit), function (on) { setBit(st, "eggMoves", bit, on); }));
      });

      var starterCard = card("Starter",
        grid([
          numField("Candy", st.candyCount || 0, function (n) { st.candyCount = clamp(n, 0, CFG.maxCandy); mark("system"); }, 0, CFG.maxCandy),
          selectField("Cost reduction", [[0, "0"], [1, "1"], [2, "2 (max)"]], st.valueReduction || 0, function (v) { st.valueReduction = parseInt(v, 10); mark("system"); }),
          numField("Friendship", st.friendship || 0, function (n) { st.friendship = clamp(n, 0, 255); mark("system"); }, 0, 255),
          numField("Classic wins", st.classicWinCount || 0, function (n) { st.classicWinCount = n; mark("system"); }, 0)
        ]),
        checkField("Passive unlocked", (st.passiveAttr || 0) > 0, function (on) { st.passiveAttr = on ? 1 : 0; mark("system"); }),
        h("div", { class: "pge-sec", text: "Abilities" }), abilityBoxes,
        h("div", { class: "pge-sec", text: "Egg moves" }), eggBoxes
      );
      wrap.appendChild(starterCard);

      if (st.moveset) {
        var ms = Array.isArray(st.moveset) ? st.moveset : [];
        wrap.appendChild(card("Saved starter moveset (read-only)", h("div", { class: "pge-note", text: ms.map(function (m) { return nameOf("moves", m); }).join(", ") || "(none)" })));
      }
    } else {
      wrap.appendChild(h("div", { class: "pge-note", text: "This species has no starter entry (not selectable as a starter)." }));
    }

    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Tab: Vouchers / Eggs / Stats
  // ---------------------------------------------------------------------------
  function renderItemsTab() {
    if (!state.system) return h("div", { class: "pge-empty", text: "No system data loaded." });
    var sys = state.system;
    var wrap = h("div");

    // vouchers — each tier gets its real in-game icon next to the count
    var vc = sys.voucherCounts = sys.voucherCounts || {};
    var vRows = h("div", { class: "pge-vrow-list" }, VOUCHERS.map(function (nm, i) {
      var key = String(i);
      if (typeof vc[key] !== "number") vc[key] = parseInt(vc[key], 10) || 0;
      var inp = h("input", { type: "number", class: "pge-in", value: vc[key], min: 0 });
      inp.addEventListener("change", function () {
        var n = clamp(parseInt(inp.value, 10) || 0, 0, 9999);
        inp.value = n;
        vc[key] = n;
        mark("system");
      });
      var icon = h("img", {
        class: "pge-vicon", src: itemIconUrl(VOUCHER_ICONS[i]),
        alt: nm + " voucher", title: nm + " voucher"
      });
      icon.addEventListener("error", function () { icon.classList.add("pge-sprite-off"); });
      return h("div", { class: "pge-vrow" },
        icon,
        h("span", { class: "pge-vname", text: nm }),
        inp
      );
    }));
    wrap.appendChild(card("Egg gacha vouchers", vRows));

    // eggs
    var eggs = sys.eggs = sys.eggs || [];
    var eggWrap = h("div");
    if (!eggs.length) eggWrap.appendChild(h("div", { class: "pge-note", text: "No eggs." }));
    eggs.forEach(function (eg, idx) {
      var box = h("div", { class: "pge-party" });
      box.appendChild(h("div", { class: "pge-party-h" },
        spriteBox(eg.species || 0, "pge-micro", 34,
          eg.isShiny ? (parseInt(eg.variantTier, 10) || 0) + 1 : 0),
        h("span", { text: "Egg #" + (idx + 1) }),
        h("span", { class: "pge-v", text: nameOf("species", eg.species) }),
        h("span", { class: "pge-spacer", style: { flex: "1" } }),
        button("Remove", function () { eggs.splice(idx, 1); mark("system"); render(); }, "warn")
      ));
      box.appendChild(grid([
        numField("Species id", eg.species || 0, function (n) { eg.species = n; mark("system"); render(); }, 0),
        selectField("Tier", [[0, "Common"], [1, "Rare"], [2, "Epic"], [3, "Legendary"]], eg.tier || 0, function (v) { eg.tier = parseInt(v, 10); mark("system"); }),
        numField("Hatch waves left", eg.hatchWaves || 0, function (n) { eg.hatchWaves = n; mark("system"); }, 0),
        selectField("Shiny", [[0, "No"], [1, "Yes"]], eg.isShiny ? 1 : 0, function (v) { eg.isShiny = !!parseInt(v, 10); mark("system"); }),
        selectField("Variant tier", [[0, "Standard"], [1, "Rare"], [2, "Epic"]], eg.variantTier || 0, function (v) { eg.variantTier = parseInt(v, 10); mark("system"); }),
        numField("Egg move index", eg.eggMoveIndex || 0, function (n) { eg.eggMoveIndex = clamp(n, 0, 3); mark("system"); }, 0, 3)
      ]));
      eggWrap.appendChild(box);
    });
    wrap.appendChild(card("Eggs",
      h("div", { class: "pge-rowbtns" }, button("Add egg", function () {
        var maxId = 0;
        eggs.forEach(function (x) { maxId = Math.max(maxId, parseInt(x.id, 10) || 0); });
        eggs.push({
          id: maxId + 1, tier: 0, sourceType: 0, hatchWaves: 10, timestamp: Date.now(),
          variantTier: 0, isShiny: false, species: 1, eggMoveIndex: 0, overrideHiddenAbility: false
        });
        mark("system"); render();
      }), button("Hatch all", hatchAllEggs)),
      eggWrap
    ));

    // stats
    var stats = sys.gameStats = sys.gameStats || {};
    var sGrid = grid(STAT_FIELDS.map(function (key) {
      if (typeof stats[key] !== "number") stats[key] = parseInt(stats[key], 10) || 0;
      return numField(STAT_LABELS[key] || key, stats[key], function (n) { stats[key] = n; mark("system"); }, 0);
    }));
    wrap.appendChild(card("Trainer stats", sGrid));

    return wrap;
  }

  // ---------------------------------------------------------------------------
  // Tab: Achievements
  // ---------------------------------------------------------------------------
  function renderAchievementsTab() {
    if (!state.system) return h("div", { class: "pge-empty", text: "No system data loaded." });
    var sys = state.system;
    sys.achvUnlocks = sys.achvUnlocks || {};
    var achv = PG_DATA.achv || [];

    var counter = h("span", { class: "pge-v" });
    function refreshCounter() {
      var n = 0;
      achv.forEach(function (a) { if (sys.achvUnlocks[a.k]) n++; });
      counter.textContent = n + " / " + achv.length + " unlocked";
    }

    var list = h("div", { class: "pge-achv-list" });
    var search = h("input", { type: "search", class: "pge-in", placeholder: "Filter by name or key…", style: { width: "100%" } });

    function fill() {
      list.innerHTML = "";
      var f = search.value.trim().toLowerCase();
      var shown = 0;
      achv.forEach(function (a) {
        if (f && a.k.toLowerCase().indexOf(f) < 0 && String(a.n || "").toLowerCase().indexOf(f) < 0) return;
        shown++;
        var cb = h("input", { type: "checkbox", checked: !!sys.achvUnlocks[a.k] });
        cb.addEventListener("change", function () {
          if (cb.checked) sys.achvUnlocks[a.k] = Date.now();
          else delete sys.achvUnlocks[a.k];
          mark("system");
          refreshCounter();
        });
        var icon = h("img", {
          class: "pge-achv-icon", src: a.i ? itemIconUrl(a.i) : "", alt: "",
          title: a.i || "", loading: "lazy"
        });
        if (!a.i) icon.classList.add("pge-sprite-off");
        icon.addEventListener("error", function () { icon.classList.add("pge-sprite-off"); });
        list.appendChild(h("div", { class: "pge-achv" },
          icon,
          h("label", { class: "pge-check" }, cb),
          h("div", { class: "pge-achv-txt" },
            h("div", { class: "pge-achv-name", text: a.n || a.k }),
            a.d ? h("div", { class: "pge-achv-desc", text: a.d }) : null
          ),
          h("span", { class: "pge-achv-key", text: a.k })
        ));
      });
      if (!shown) list.appendChild(h("div", { class: "pge-empty", text: "No match." }));
    }
    search.addEventListener("input", fill);

    function setAll(on) {
      if (on) {
        var t = Date.now();
        achv.forEach(function (a) { sys.achvUnlocks[a.k] = t; });
      } else {
        sys.achvUnlocks = {};
      }
      mark("system");
      fill();
      refreshCounter();
    }

    fill();
    refreshCounter();

    return h("div", null,
      card("Achievements",
        h("div", { class: "pge-note", text: "Tick or untick individual achievements. The right-hand key is what the game stores in achvUnlocks; names/descriptions come from the upstream locale." }),
        h("div", { class: "pge-rowbtns" },
          button("Unlock all", function () { setAll(true); }, "primary"),
          button("Lock all", function () { setAll(false); }, "warn"),
          counter
        ),
        search
      ),
      list
    );
  }

  // ---------------------------------------------------------------------------
  // Tab: Live Run
  // ---------------------------------------------------------------------------
  function renderRunTab() {
    if (!state.session) {
      return h("div", null,
        h("div", { class: "pge-empty", text: "No active run loaded (lastSessionSlot=" + state.slot + ")." }),
        h("div", { class: "pge-rowbtns", style: { justifyContent: "center" } },
          button("Load session for slot " + state.slot, async function () {
            try {
              var s = await getSessionData(state.slot);
              if (s) { state.session = s; state.dirty.session = false; setStatus("Session loaded.", "ok"); }
              else setStatus("No session found in slot " + state.slot + ".", "warn");
            } catch (e) { setStatus("Session load failed: " + e.message, "err"); }
            render();
          }, "primary")
        )
      );
    }
    var sess = state.session;
    var wrap = h("div");
    wrap.appendChild(h("div", { class: "pge-note", text: "Edits here change the run's savedata. Save & Sync writes it; reload the page (or start the run again) to apply. The server may clamp impossible values." }));

    sess.arena = sess.arena || {};
    wrap.appendChild(card("Run",
      grid([
        numField("Money", sess.money || 0, function (n) { sess.money = n; mark("session"); }, 0),
        numField("Wave index", sess.waveIndex || 0, function (n) { sess.waveIndex = n; mark("session"); }, 1),
        selectField("Biome", BIOMES, sess.arena.biome || 0, function (v) { sess.arena.biome = parseInt(v, 10); mark("session"); }),
        selectField("Game mode", GAME_MODES, sess.gameMode || 0, function (v) { sess.gameMode = parseInt(v, 10); mark("session"); }),
        numField("Score", sess.score || 0, function (n) { sess.score = n; mark("session"); }, 0),
        numField("Play time (s)", sess.playTime || 0, function (n) { sess.playTime = n; mark("session"); }, 0)
      ])
    ));

    // party
    var party = sess.party = sess.party || [];
    var luckTotal = party.reduce(function (a, p) { return a + (parseInt(p.luck, 10) || 0); }, 0);
    var partyWrap = h("div");
    party.forEach(function (p, idx) { partyWrap.appendChild(renderPartyMember(p, idx, party)); });
    wrap.appendChild(card("Active party — team luck " + luckTotal, partyWrap));

    // modifiers
    var mods = sess.modifiers = sess.modifiers || [];
    var modWrap = h("div", { class: "pge-mods" });
    mods.forEach(function (m, i) {
      var row = h("div", { class: "pge-mod" });
      var idIn = h("input", { type: "text", class: "pge-in", value: m.typeId || "" });
      idIn.addEventListener("change", function () { m.typeId = idIn.value.trim(); mark("session"); });
      var stack = h("input", { type: "number", class: "pge-in n", value: m.stackCount || 1, min: 1 });
      stack.addEventListener("change", function () { m.stackCount = clamp(parseInt(stack.value, 10) || 1, 1, 9999); mark("session"); });
      row.appendChild(idIn);
      row.appendChild(stack);
      row.appendChild(button("×", function () { mods.splice(i, 1); mark("session"); render(); }, "warn"));
      modWrap.appendChild(row);
    });
    if (!mods.length) modWrap.appendChild(h("div", { class: "pge-note", text: "No modifiers." }));

    var addId = h("input", { type: "text", class: "pge-in", placeholder: "TYPE_ID e.g. SHINY_CHARM", list: "pge-modlist" });
    var addStack = h("input", { type: "number", class: "pge-in n", value: 1, min: 1 });
    var dl = h("datalist", { id: "pge-modlist" });
    MOD_SUGGEST.forEach(function (t) { dl.appendChild(h("option", { value: t })); });

    wrap.appendChild(card("Modifiers / items",
      h("div", { class: "pge-note", text: "typeId must match a real modifier id. className is left blank; if the run will not rebuild an item, remove it and add it again rather than guessing the internal class." }),
      modWrap,
      h("div", { class: "pge-rowbtns" },
        addId, addStack,
        button("Add", function () {
          var id = addId.value.trim();
          if (!id) return;
          mods.push({
            player: true, typeId: id, typePregenArgs: null, args: [],
            stackCount: clamp(parseInt(addStack.value, 10) || 1, 1, 9999), className: ""
          });
          addId.value = "";
          mark("session"); render();
        }, "primary")
      ),
      dl
    ));

    return wrap;
  }

  function renderPartyMember(p, idx, party) {
    var box = h("div", { class: "pge-party" });
    box.appendChild(h("div", { class: "pge-party-h" },
      h("span", { text: "#" + (idx + 1) }),
      h("span", { text: nameOf("species", p.species) }),
      h("span", { class: "pge-v", text: "Lv " + (p.level || 0) })
    ));

    box.appendChild(grid([
      numField("Species id", p.species || 0, function (n) { p.species = n; mark("session"); render(); }, 0),
      textField("Nickname", p.nickname, function (v) { p.nickname = v; mark("session"); }),
      numField("Level", p.level || 0, function (n) { p.level = clamp(n, 1, 10000); mark("session"); render(); }, 1),
      numField("Exp", p.exp || 0, function (n) { p.exp = n; mark("session"); }, 0),
      numField("Friendship", p.friendship || 0, function (n) { p.friendship = clamp(n, 0, 255); mark("session"); }, 0, 255),
      numField("Luck", p.luck || 0, function (n) { p.luck = clamp(n, 0, 99); mark("session"); }, 0),
      selectField("Nature", NATURES.map(function (n, i) { return [i, n]; }), p.nature || 0, function (v) { p.nature = parseInt(v, 10); mark("session"); }),
      numField("Ability index", p.abilityIndex || 0, function (n) { p.abilityIndex = clamp(n, 0, 2); mark("session"); }, 0, 2),
      selectField("Shiny", [[0, "No"], [1, "Yes"]], p.shiny ? 1 : 0, function (v) { p.shiny = !!parseInt(v, 10); mark("session"); }),
      selectField("Variant", [[0, "0"], [1, "1"], [2, "2"]], p.variant || 0, function (v) { p.variant = parseInt(v, 10); mark("session"); }),
      selectField("Status", STATUSES.map(function (n, i) { return [i, n]; }), p.status && typeof p.status === "object" ? p.status.effect || 0 : 0, function (v) {
        var eff = parseInt(v, 10);
        if (eff === 0) p.status = null;
        else { p.status = p.status && typeof p.status === "object" ? p.status : {}; p.status.effect = eff; }
        mark("session");
      })
    ]));

    box.appendChild(h("div", { class: "pge-note", text: "HP and the six stats are recalculated from level, IVs and nature when the run loads, so they are not editable here. Change the level or IVs instead." }));

    // IVs
    if (!Array.isArray(p.ivs)) p.ivs = [0, 0, 0, 0, 0, 0];
    while (p.ivs.length < 6) p.ivs.push(0);
    box.appendChild(h("div", { class: "pge-sec", text: "IVs" }));
    box.appendChild(grid(p.ivs.map(function (v, i) {
      return numField(["HP", "Atk", "Def", "SpA", "SpD", "Spe"][i], v, function (n) { p.ivs[i] = clamp(n, 0, 31); mark("session"); }, 0, 31);
    })));

    // Moves
    box.appendChild(h("div", { class: "pge-sec", text: "Moves" }));
    var moveset = p.moveset = p.moveset || [];
    while (moveset.length < 4) moveset.push({ moveId: 0, ppUsed: 0, ppUp: 0 });
    moveset.forEach(function (m) {
      var row = h("div", { class: "pge-move" });
      var idIn = h("input", { type: "number", class: "pge-in", value: m.moveId || 0, min: 0 });
      idIn.addEventListener("change", function () { m.moveId = parseInt(idIn.value, 10) || 0; mark("session"); render(); });
      var ppUsed = h("input", { type: "number", class: "pge-in", value: m.ppUsed || 0, min: 0 });
      ppUsed.addEventListener("change", function () { m.ppUsed = parseInt(ppUsed.value, 10) || 0; mark("session"); });
      var ppUp = h("input", { type: "number", class: "pge-in", value: m.ppUp || 0, min: 0, max: 3 });
      ppUp.addEventListener("change", function () { m.ppUp = clamp(parseInt(ppUp.value, 10) || 0, 0, 3); mark("session"); });
      row.appendChild(idIn);
      row.appendChild(ppUsed);
      row.appendChild(ppUp);
      row.appendChild(h("span", { class: "pge-name", text: nameOf("moves", m.moveId) }));
      box.appendChild(row);
    });
    box.appendChild(h("div", { class: "pge-note", text: "inputs = moveId / ppUsed / ppUp" }));

    return box;
  }

  // ---------------------------------------------------------------------------
  // Hotkey + boot
  // ---------------------------------------------------------------------------
  function togglePanel() {
    if (!ui.panel) return;
    ui.panel.classList.toggle("pge-hidden");
  }

  function start() {
    installFetchSniffer();
    buildPanel();
    render();

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Insert" || e.key === "`" || e.key === "~") {
        e.preventDefault();
        togglePanel();
      }
    });

    window.PGE = {
      state: state,
      ctx: ctx,
      api: api,
      render: render,
      reload: boot,
      save: saveAndSync,
      verify: function () { return verifyServer(false); },
      unlockStarters: unlockAllStarters,
      unlockModes: unlockModesAndAchv,
      hatchEggs: hatchAllEggs,
      cleanSlate: cleanSlate,
      loadServerVersion: loadServerVersion
    };

    boot();
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
