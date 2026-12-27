# Pocket Tea Shop

A cozy magical tea shop simulation game for the web, inspired by **Breaktime Studios'** classic iOS titles *Pocket Potions* and *Sweet Shop*.

## Editable JSON Data Files
All balance numbers, prices, recipes, quests, starter layout, palette, and sound recipes live in plain JSON:
- `src/config/game.config.json` — grid size, limits, starting currency, economy & mixing tuning, station prices, and palette
- `src/config/starter-state.json` — starter herbs, tea cups, and initial shop layout
- `src/data/ingredients/ingredients.json` — all 8 magical tea herbs
- `src/data/teas/teas.json` — all 10 tea recipes and customer effects
- `src/data/decor/decor.json` — all 10 shop decorations
- `src/data/pets/pets.json` — all 4 mascot pets
- `src/data/customers/customers.json` — all 6 customer archetypes
- `src/data/quests/quests.json` — all 10 Grandma Willow mentor quests
- `src/data/levels/levels.json` — all 12 shop level milestones
- `src/audio/sfx.json` — all 16 Web Audio SFX recipes and ambient music-box notes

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
- **Drag** to pan the room; **Scroll** to zoom; **Esc** cancels placement / closes modals.
