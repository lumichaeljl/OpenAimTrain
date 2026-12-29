# OpenAimTrain

A free, open source aim trainer for Windows. It plays KovaaK's scenarios and playlists, works offline, and needs no account.

![Four of the included scenarios](docs/gameplay.gif)

## Play

1. Download `OpenAimTrain.zip` from [Releases](../../releases).
2. Unzip it and run `OpenAimTrain.exe`.

Windows may warn about an unknown publisher, because the app isn't code-signed. Choose **More info**, then **Run anyway**.

## What you can do

- **Play over 6,000 scenarios.** They're all included: 6,014 made by the KovaaK's community and 7 made for this project.
- **Search** all of them by name.
- **Make playlists** and set how many runs each scenario gets.
- **Make scenarios** with sliders, while the result plays next to them.
- **Bring your sensitivity** from Valorant, CS2, Apex Legends, Overwatch 2, Marvel Rivals, Call of Duty, Fortnite, Rainbow Six Siege, Deadlock, Destiny 2 or Team Fortress 2. For any other game, enter your cm per full turn.
- **Set it up your way:** crosshair, field of view, colours, frame rate limit and sounds.

![The scenario maker](docs/scenario-maker.jpg)

## Add your own files

Press **Open my files** and drop them in:

| Folder | What goes in it |
|---|---|
| `Scenarios` | `.sce` files |
| `Playlists` | `.json` playlists. They only name their scenarios, so add those files too. |
| `Sounds` | `shotSound.ogg` and `hitSound.ogg`, to replace the built-in ones |

Go back to the app and they're in the list. Everything you add or make is in the `library` folder next to `OpenAimTrain.exe`. When you update, move that folder to the new version.

## KovaaK's compatibility

Targets, movement, timing and scoring are read from the scenario file, but some details differ, so scores aren't comparable with KovaaK's leaderboards.

Not supported yet: projectiles (they hit instantly), recoil, spread, aiming down sights, crouching, jetpacks, time-based and distance-based score bonuses, and scenarios whose map is in a separate file.

## Keys

| Key | Action |
|---|---|
| Esc | Pause |
| F | Restart |
| R | Reload |
| Ctrl+F | Search |
| F11 | Full screen |

## Build it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm start
```

`npm test` runs the tests and `npm run build` makes the Windows zip.

| Folder | Contents |
|---|---|
| `src/game` | Scenario format, physics, rules |
| `src/view` | Drawing and sound |
| `src/ui` | Menus, settings, editors |
| `src/desktop` | Window and files |
| `assets/scenarios/community` | Community scenarios |
| `assets/scenarios/starter` | Scenarios made for this project |
| `assets/playlists` | The starter playlist |

## Credits and license

The code, gun model, sounds and starter scenarios are under the [MIT license](LICENSE). The hands holding the gun are based on the [MakeHuman](https://github.com/makehumancommunity/makehuman) base model, which is public domain (CC0).

The community scenarios are not. They belong to the people who made them, are named in the app where the file says who that is, and were collected in [fvolpe83/Scenarios](https://github.com/fvolpe83/Scenarios). If one is yours and you want it removed, open an issue.

Not affiliated with or endorsed by KovaaK's or its developers.
