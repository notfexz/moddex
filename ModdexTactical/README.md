# Moddex Tactical Tag CLI — Rooted Android Edition

This package runs the Moddex Frida menu for **Tactical Tag** (`com.tacticalV28`) directly on a **rooted ARM64 Android/Meta Quest device**. It uses the official Frida 17.18.0 Android ARM64 `frida-inject` binary. After copying the folder to the headset, it does not need a PC, ADB connection, Python client, or running `frida-server`.

> Use this only on hardware and software you are authorized to modify. Game updates can break IL2CPP class or method names, and modifications may cause crashes or account sanctions.

## Features

Press the left **X** button to open and close the menu. The menu pointer is your right hand. On the first open of each session, a short **Moddex** intro animation plays. The menu background is dark green and the buttons are red.

- **Main page:** Movement, Rig, Cosmetics, Shiny Rocks, PlayFab, Replay, OP, Settings, Info.
- **Movement page:** Fly, Mosa Speed, Pull Mod, Platforms [G], No Clip.
- **Rig page:** Giant, Tiny, Normal Size, Big Arms, Tiny Arms, Normal Arms, Invisible, Visible.
- **Cosmetics page:** **Give All Cosmetics**.
- **Shiny Rocks page:** **Infinite Shiny Rocks** toggle, Give 1,000,000 Shiny Rocks, Give 100,000 Shiny Rocks.
- **PlayFab page:** Create Bot spawns up to 3 bots that fly in an orbit around you. Remove Bot removes the last bot, and Remove All Bots removes every bot.
- **Replay page:** **Record Replay** toggle, starts recording and saves on stop. **Replay Editor** opens `https://notfexz.github.io/moddex/replay/`.
- **OP page:** Set Master, Kick All, Anticheat Bypass.
- **Settings page:** Fly Speed+, Fly Speed-, Platform Color.
- **Info page:** Website, Replay Editor, Freebuff, Owner, Version, and game info.

Mosa Speed boosts movement speed with a velocity boost and speed field tweak. Pull Mod pulls other player rigs toward you while it is on.

This Tactical Tag version does not include VIP features or killing features. It also does not include Gore Spam or Anti Monster.

The menu finds Tactical Tag classes at runtime, so it does not depend on one fixed set of class names. Because Tactical Tag builds can change, some mods may not work in every version. Check the `[Moddex]` logs with `--foreground` to see which classes it found.

## Replay recording (camera mod)

1. In Tactical Tag, open the menu, go to **Replay**, and turn on **Record Replay**.
2. Play like normal. The menu header shows **REC** while recording.
3. Turn off **Record Replay** to save. The file is saved as a `.moddexreplay` file in:

   ```text
   /storage/emulated/0/Download/ModdexReplay/
   ```

4. Copy the `.moddexreplay` file to a PC. Open `https://notfexz.github.io/moddex/replay/` in a browser, open the file, and view the recording from a free third-person camera. You can orbit, pan, zoom, scrub the timeline, and change playback speed.

## Stealth

**Stealth:** The menu automatically hides Frida and Moddex traces before it loads. It filters memory-map, status, mount, environment and network files. It renames Frida threads and hides the runtime files from file scans. **Anticheat Bypass** also patches game anticheat check methods that return boolean values.

## Run from Downloads

1. Extract the `ModdexTactical` folder so this file exists:

   ```text
   /storage/emulated/0/Download/ModdexTactical/run-android.sh
   ```

2. Start **Tactical Tag** and wait until it finishes loading.
3. Open Termux and run:

   ```sh
   su -c "sh '/storage/emulated/0/Download/ModdexTactical/run-android.sh'"
   ```

Root is required. The launcher searches for a running IL2CPP/Unity process whose command line contains `com.tacticalV28` or `tactical`. If that does not uniquely identify the game, it falls back to the only running IL2CPP process.

## If automatic detection fails

Find the process:

```sh
su -c 'ps -A | grep -i tactical'
```

Then provide either its PID or exact package/process name:

```sh
su -c "sh '/storage/emulated/0/Download/ModdexTactical/run-android.sh' --pid 12345"
```

```sh
su -c "sh '/storage/emulated/0/Download/ModdexTactical/run-android.sh' --target com.tacticalV28"
```

For diagnostic logs, add `--foreground`. Fully restart Tactical Tag before injecting again. The menu also writes a log file to `/storage/emulated/0/Download/ModdexTactical.log` so you can check what loaded on the device.

If the menu does not open after injection, open that log file and check the `[Moddex]` lines for the input backend, player class and button trigger class.

## Rebuild after editing

On a computer with Node.js:

```sh
npm install
npm run check
```

The editable menu source is `moddex_menu.ts`; the generated combined agent is `android/agent.js`.
