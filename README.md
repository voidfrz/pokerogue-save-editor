# PokéRogue Online Save Editor

A single-file, dependency-free editor for your **PokéRogue online save** — the one
the server holds, not `localStorage`. Paste one line into the browser console and
a draggable panel appears over the game.

No install, no userscript manager, no build step required. One JavaScript file.

```
Presets · Dex / Starters · Vouchers / Eggs / Stats · Achievements · Live Run
```

> This edits **your own** save by calling the same endpoints the game calls, with
> your own session cookie. The server still validates everything and can reject or
> flag a save. Read [Saving & safety](#saving--safety) before you go wild.

---

## Install (one click)

Open <https://pokerogue.net> and log in. Open the console (below), then paste this
and hit Enter. Hover the block and press the **copy** icon GitHub shows in the
top-right corner.

```js
fetch("https://raw.githubusercontent.com/voidfrz/pokerogue-save-editor/main/pokerogue-online-editor.min.js?t=" + Date.now())
  .then(r => r.text())
  .then(code => (0, eval)(code));
```

That fetches the current build and runs it on the page. The panel appears
top-left, drag it by its header. **Insert** or **` / ~** hides/shows it later.

### Opening the console

| Browser | Shortcut |
|---|---|
| Chrome / Edge / Brave (Windows, Linux) | `F12`, then the **Console** tab — or `Ctrl` + `Shift` + `J` |
| Chrome / Edge (macOS) | `Cmd` + `Option` + `J` |
| Firefox (Windows, Linux) | `Ctrl` + `Shift` + `K` |
| Firefox (macOS) | `Cmd` + `Option` + `K` |
| Safari | Settings → Advanced → *Show features for web developers*, then `Cmd` + `Option` + `C` |

### If the console refuses to paste

Chrome, Edge, Brave and Firefox block clipboard pastes into the console until you
opt in. You get a warning like *“Warning: Don’t paste code into the DevTools
Console…”*.

1. Click into the console input (where you would type).
2. Type this exactly, then press Enter:

```
allow pasting
```

3. Paste the loader again. It will go through.

Firefox may also ask you to type the phrase before the paste is accepted — same
word, same place. On Safari, paste normally; if prompted, choose **Allow Paste**.

### Manual install

If you would rather not eval anything, open
[`pokerogue-online-editor.min.js`](pokerogue-online-editor.min.js), click the
**copy raw file** icon (top-right of the file view), then paste the whole thing
into the console on `pokerogue.net`.

The readable build is
[`pokerogue-online-editor.js`](pokerogue-online-editor.js) — same behaviour, with
comments.

---

## What it can do

| Tab | Contents |
|---|---|
| **Presets** | Unlock + max every starter, unlock all modes and achievements, hatch every egg, and a two-step **clean slate** that rebuilds the account as a brand-new save (27 default starters only, nothing else). |
| **Dex / Starters** | Per species: caught/seen, gender, shiny tier, six IVs, all 25 natures, ability slots + passive, egg moves, candy, cost reduction, friendship, classic wins. Picking a species shows its in-game sprite. |
| **Vouchers / Eggs / Stats** | Voucher counts with their real icons, the egg list (species, tier, shiny, variant, waves left), and every `gameStats` field. |
| **Achievements** | All 76 achievements with real names, descriptions and badges. Tick/un-tick individually, or unlock/lock all. |
| **Live Run** | Money, wave, biome, mode, score, play time; party members (species, level, exp, nature, IVs, moves, shiny/variant, status); run modifiers. |

Sprites, voucher icons and achievement badges are loaded from `pokerogue.net`
itself at runtime — the repo ships no game art.

A few things the editor deliberately does **not** offer, because the game
recomputes them on load and any edit would be discarded:

- party `hp` / `stats` (derived from level, IVs and nature),
- anything that requires a live scene object when the game is not in a run.

---

## Saving & safety

The server is the source of truth. The editor:

1. loads your system data and current run from `api.pokerogue.net`,
2. lets you edit a copy in memory,
3. **Save & Sync** posts it through `/savedata/updateall`,
4. reload the page so the client reads the new save.

Buttons:

- **Verify on server** — asks `/savedata/system/verify` whether the server
  accepts what you have. If it says invalid, it returns its own copy.
- **Revert to snapshot** — restores the data captured when the panel opened. It
  edits memory only; nothing is sent until Save & Sync.
- **Re-scan memory** — tries to attach to the live Phaser scene. Phaser 4 usually
  has no reachable global, so the editor normally runs in API mode. That is fine.

**Do not spam Save & Sync.** The server rate-limits saves; a `429` shows in the
status bar. One sync, wait a few seconds, verify.

Editing your own save can get your account flagged or reset. That is a server
policy, not a bug in the tool. Keep a copy of your JSON if you are about to
change something irreversible — the in-memory snapshot dies with the tab.

---

## Build from source

```bash
npm install          # jsdom + terser, dev only
node build.mjs       # pulls enums/locales, writes both builds
node test.mjs        # jsdom suite against a mocked API
node test.mjs pokerogue-online-editor.min.js
node serve.mjs 8123  # local preview with a mock save: /preview.html#dex
```

`build.mjs` downloads the current enums and achievement locale from
`pagefaultgames/pokerogue` + `pokerogue-locales` and injects them as `PG_DATA`:
1,084 species, 952 moves, 76 achievements (with icon frames) and the 27 default
starters. Nothing is hand-copied, so a rebuild tracks upstream.

| File | Role |
|---|---|
| `editor.core.js` | the editable source (UI, presets, API layer) |
| `build.mjs` | injects `PG_DATA`, minifies, writes both deliverables |
| `test.mjs` | jsdom tests: boot, every tab, presets, sync payload, sprites, achievements, clean slate |
| `pokerogue-online-editor.js` / `.min.js` | generated builds — do not edit by hand |
| `preview.html` + `serve.mjs` | local harness with a fake save and mocked API |

---

## Notes

- The panel is an overlay injected into the page; it does not patch the game.
  API edits apply on reload.
- `PKR-Client-Version` is best-effort (`1.12.2` at the time of writing). Set
  `window.PGE_CLIENT_VERSION` before pasting if upstream bumps it.
- The clean-slate preset keeps every `gameStats` key at `0` on purpose — sending
  `{}` makes the server reject the save with `400 no playtime found`.
- Pokémon, sprites and PokéRogue are © their respective owners. This repo
  contains no game assets.

---

## License

MIT — see [LICENSE](LICENSE).
