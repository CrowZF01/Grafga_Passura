# Passura

A 3D roguelike that runs in your browser. Mix four elements into 34 spells, survive 10 minutes, and beat the Carved King.

**[Play it now](https://passura-phi.vercel.app)** on a computer with a keyboard and mouse. There is nothing to install.

![Passura main menu](screenshots/menu.webp)

## How it plays

Press `1` `2` `3` `4` to add Fire, Water, Earth, or Lightning, up to three at a time. Then click to cast. Every mix is a different spell, and the order doesn't matter.

| Fire Tornado (Fire, Fire, Water) | Wrath of Heaven (Lightning x3) | Ice Age (Water x3) |
|---|---|---|
| ![Fire Tornado](screenshots/spell-fire-tornado.webp) | ![Wrath of Heaven](screenshots/spell-wrath-of-heaven.webp) | ![Ice Age](screenshots/spell-ice-age.webp) |

Level up to pick cards that change how your spells work. Every spell can evolve into a stronger version.

| Pick a card | Check your spells |
|---|---|
| ![Card choice](screenshots/cards.webp) | ![Spellbook](screenshots/spellbook.webp) |

## Four maps, four bosses

Beat the boss to open the gate to the next map. After the Carved King, you can keep going in Endless, on one big map with all four lands.

| Rice Terraces: Ocean Lord | Stone Cliffs: Granite Giant |
|---|---|
| ![Rice Terraces](screenshots/map-rice-terraces.webp) | ![Stone Cliffs](screenshots/map-stone-cliffs.webp) |
| **The Village: Thunder Rooster** | **Ember Crater: Carved King** |
| ![The Village](screenshots/map-village.webp) | ![Ember Crater](screenshots/map-ember-crater.webp) |

## Wizards

You start with your wizard's element plus one more of your choice.

| Wizard | Element | HP | Ability |
|---|---|---|---|
| Ember | Fire | 120 | Firestorm: burns nearby enemies |
| Marina | Water | 110 | Tidal Guard: pushes enemies back and gives a shield |
| Terra | Earth | 150 | Earthbind: stuns enemies and halves the damage you take |
| Volt | Lightning | 95 | Blink: teleports and strikes |

## Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` and mouse | Move and look |
| `1` `2` `3` `4` | Add elements, up to 3 |
| Left click | Cast where you aim |
| Right click | Cast around you |
| `Space` / `Shift` | Jump / dash |
| `F` | Wizard ability |
| `R` / `Q` | Repeat last spell / undo last element |
| `E` | Open chests, use shrines, enter gates |
| `H` | Show or hide the controls while playing |
| `Esc` / `M` | Pause / mute |

## All 34 spells

<details>
<summary>Show the full list</summary>

| Mix | Spell | What it does |
|---|---|---|
| Fire | Fireball | Explodes and burns enemies |
| Water | Tide Blade | Cuts through everything, then comes back |
| Earth | Earth Spikes | A row of spikes throws enemies into the air |
| Lightning | Arc Bolt | Hits at once and jumps to 4 more enemies |
| Fire + Fire | Flame Burst | Bomb that splits into 5 |
| Fire + Water | Boiling Fog | Fog that soaks, burns and slows |
| Fire + Earth | Magma Golem | Summons a golem that fights for you |
| Fire + Lightning | Plasma Orb | Slow orb that zaps everything near it, then explodes |
| Water + Water | Tidal Wave | Huge wave that carries enemies away |
| Water + Earth | Swamp Maw | Swamp that sucks enemies in, then spikes them |
| Water + Lightning | Tornado | Lifts every enemy it touches |
| Earth + Earth | Rolling Boulder | Grows bigger and hits harder as it rolls |
| Earth + Lightning | Magnet Totem | Pulls enemies in and shocks them |
| Lightning + Lightning | Lightning Dash | You become lightning and strike everything on the way |
| Fire + Fire + Fire | Sunbeam | Beam from the sky that follows your aim |
| Fire + Fire + Water | Fire Tornado | Tornado of fire that pulls enemies in |
| Fire + Fire + Earth | Meteor | Falls from the sky, then keeps rolling |
| Fire + Fire + Lightning | Plasma Laser | Laser through everything, followed by explosions |
| Fire + Water + Water | Geyser Field | 8 geysers launch enemies into the air |
| Fire + Water + Earth | Primal Wave | Fire, water and stone sweep everything in front of you |
| Fire + Water + Lightning | Typhoon | A storm spins around you and moves with you |
| Fire + Earth + Earth | Volcano | Raises a volcano that bombards enemies |
| Fire + Earth + Lightning | Sky Hammer | A giant hammer falls and stuns everyone |
| Fire + Lightning + Lightning | Plasma Needles | 10 needles hunt down enemies |
| Water + Water + Water | Ice Age | Freezes everyone around you, then shatters them |
| Water + Water + Earth | Kraken | Giant tentacles slam enemies |
| Water + Water + Lightning | Storm Cloud | Cloud that chases enemies with rain and lightning |
| Water + Earth + Earth | Avalanche | A wall of boulders rolls forward |
| Water + Earth + Lightning | Ancient Grove | Roots hold enemies and heal you |
| Water + Lightning + Lightning | Storm Guard | 5 orbs circle you and shoot lightning |
| Earth + Earth + Earth | Earthquake | 3 shockwaves, stronger with more enemies around |
| Earth + Earth + Lightning | Titan Hands | Two stone hands crush everything between them |
| Earth + Lightning + Lightning | Black Hole | Swallows enemies, then collapses |
| Lightning + Lightning + Lightning | Wrath of Heaven | Lightning strikes every enemy you can see |

</details>

## Run it yourself

Download or clone this repo, then open `index.html` in Chrome, Edge, or Firefox on a computer. There is nothing to install or build.

## Where it comes from

Passura began as a 2D game, a group project by Arvin, Devon and Felix. Felix Benedictus Setiawan ([@CrowZF01](https://github.com/CrowZF01)) then rebuilt it in 3D.

## Made with

- Plain JavaScript and [three.js](https://threejs.org) (MIT)
- Londrina Solid and Alegreya Sans fonts (SIL Open Font License)
- Patterns inspired by [Pa'ssura' Toraja carvings](https://www.detik.com/sulsel/budaya/d-6512516/15-ukiran-toraja-penuh-makna-serta-artinya) from South Sulawesi, Indonesia, redrawn in a simple style
