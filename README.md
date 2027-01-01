# PocketForge

<div align="center">

**Little games, lovingly forged.**

PocketForge is a cozy, data-driven web game framework for artists and animators —
swap in your own art, stories, and JSON content, and build a game of your own.

</div>

## Included sample game: Willow & Whisk

▶️ **Play it live:** https://a-y-u-s-h-y-a.github.io/pocket_forge/

PocketForge ships with a complete sample game, **Willow & Whisk — A Pocket Tea
Shop**: a cozy magical tea shop simulation for the web, inspired by **Breaktime
Studios'** classic iOS titles *Pocket Potions* and *Sweet Shop*. Brew magical
teas for Grandma Willow's guests, grow herbs, decorate your shop, and complete
her mentor quests.

Willow & Whisk doubles as a worked example — everything in it is built the
PocketForge way, so you can learn from it, remix it, or replace it entirely.

## Build your own game with PocketForge

PocketForge is made to be customised. The sample game's content already lives
in plain JSON, and the engine is split into small, single-purpose systems:

- `src/data/**` — swap the JSON (herbs, recipes, decor, pets, customers, quests,
  levels) for your own game's content. No code changes needed for new content.
- `src/config/game.config.json` — grid size, limits, economy & mixing tuning,
  station prices, palette, and the configurable `trash.textures` SVG/PNG/WebP
  pool all live here.
- `src/render/**` — the canvas renderer and sprite drawing. Replace the draw
  functions with your own art direction.
- `src/systems/**` — gameplay systems (brewing, customers, quests, economy…),
  each in its own module, communicating over a small event bus.
- `src/ui/**` — HUD, bottom bar, and modal views, styled by
  `src/styles/*.css`.

Planned direction: editors and templates so artists and animators can build
whole games with little or no code. Contributions that move PocketForge that
way are very welcome — see the Willow & Whisk sections below as a reference
implementation.

### Willow & Whisk's editable JSON data files

All balance numbers, prices, recipes, quests, starter layout, palette, and sound recipes live in plain JSON:

- `src/config/game.config.json` — grid size, limits, starting currency, economy & mixing tuning, station prices, and palette
- `src/config/starter-state.json` — starter herbs, tea cups, and initial shop layout
- `src/data/ingredients/ingredients.json` — all 8 magical tea herbs
- `src/data/teas/teas.json` — all 10 tea recipes and customer effects
- `src/data/decor/decor.json` — all 10 shop decorations
- `src/data/pets/pets.json` — mascot catalog, shop art, and pet stats
- `src/data/pets/pet-animations.json` — optional PNG/SVG frame lists for each pet clip, with frame timing and idle/happy clip names. Adjacent frames blend during playback, and clip changes fade smoothly.
- `src/data/customers/customers.json` — all 6 customer archetypes
- `src/data/quests/quests.json` — all 10 Grandma Willow mentor quests
- `src/data/levels/levels.json` — all 12 shop level milestones
- `src/audio/sfx.json` — all 16 Web Audio SFX recipes and ambient music-box notes

To rebuild the imported layered pet animations from an extracted asset folder,
run `python scripts/convert_pet_animations.py --source <asset-folder>` (Pillow
is required). The converter writes transparent PNG frames under
`public/textures/pets/imported/` and refreshes the pet animation manifest.

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Controls

- **Click / Tap** planters, kettles, display tables, guests, pets, and spills.
- **Space** taps the active kettle stirring bar or collects a ready brew.
- **Drag** to pan the room; **Scroll** or **pinch** to zoom; **Esc** cancels placement / closes modals.
- **Mobile:** first touch enters fullscreen + landscape (Android locks orientation; iOS prompts you to rotate). The ⛶ button in the top-right HUD toggles fullscreen any time.

## License

PocketForge and Willow & Whisk are **free to use, remix, and build on — with
no attribution required** — under the
[PocketForge Non-Commercial License](LICENSE).

The one hard rule for licensees: **you may not earn money with it.** No
selling games made with PocketForge, no ads or in-app purchases, no paid
access or commissions — no commercial use of any kind, and derivatives must
stay free and non-commercial too.

The PocketForge copyright holders themselves keep full commercial rights
(clause 0 of the license): they may sell or commercially license PocketForge
and Willow & Whisk while everyone else's use stays non-commercial. (This is a
custom license rather than standard "open source": the non-commercial
restriction for licensees is intentional, and it is also why no attribution
is demanded.)

Made something with PocketForge? A credit — *"Built with PocketForge"* — is
appreciated, never required.
