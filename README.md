# FexzdClient for Scary Baboon — Rooted Android Edition

This package runs the FexzdClient Frida menu directly on a **rooted ARM64 Android/Meta Quest device**. It is based on the supplied Bwah menu example. See `INFO.txt` for all details and commands in one plain text file. It uses the official Frida 17.18.0 Android ARM64 `frida-inject` binary. After copying the folder to the headset, it does not need a PC, ADB connection, Python client, or running `frida-server`.

> Use this only on hardware and software you are authorized to modify. Game updates can break IL2CPP class or method names, and modifications may cause crashes or account sanctions.

## Features

Press the left **X** button to open and close the menu. The menu pointer is your right hand. On the first open of each session, a short **FexzdClient** intro animation plays. The menu background is dark green and the buttons are red.

- **OP page:** Fly, Platforms, No Clip, Crash All, Crash Gun, Gore Spam, Kill Gun, Kill All, Kick All, Anti Monster, Anticheat Bypass, Infinite Gold, VIP Room, Set Master, Destroy All, Lag All.
- **Misc page:** Staff Room, Buy All Shop Items, Add Coins, and other mods.
- **Spawn Items page:** Next Item, Prev Item, and Spawn. It spawns the selected item in your right hand.
- **Prefabs page:** Spawn a known item or weapon prefab in your right hand.
- **PlayFab page:** Create Bot spawns up to 3 PlayFab bots that fly in an orbit around you. Remove Bot removes the last bot, and Remove All Bots removes every bot.
- **Info page:** Shows the menu version and that it is based on the Stripes BWAH menu. It has buttons for the website (`https://notfexz.github.io/fexzdclient/`), Freebuff, the owner page, GitHub, and stripes.lol.

Crash Gun, Kill Gun, and Gore Spam fire while you hold the right trigger. Gore Spam summons dead baboon ragdolls at your aim point. Anti Monster, Anticheat Bypass, and Infinite Gold are toggles.

**Stealth:** The menu automatically hides Frida and Fexzd traces before it loads. It filters memory-map, status, mount, environment and network files. It hides the FexzdInject package from package scans. It renames Frida threads and hides the runtime files from file scans. **Anticheat Bypass** also patches game anticheat check methods that return boolean values.

## FexzdInject APK

`FexzdInject.apk` is an Android app with the same dark green and red menu style. It shows the credits, a **Website** button that opens `https://notfexz.github.io/fexzdclient/`, and an **INJECT** button. That button runs:

```sh
su -c "sh '/storage/emulated/0/Download/FexzdClient/run-android.sh'"
```

Install it with `adb install -r FexzdInject.apk`, or copy it to the device and open it to install. Start Scary Baboon first, then open FexzdInject and tap **INJECT**. Grant root access when asked. The app shows the command output on screen.

## Run from Downloads

1. Extract the `FexzdClient` folder so this file exists:

   ```text
   /storage/emulated/0/Download/FexzdClient/run-android.sh
   ```

2. Start **Scary Baboon** and wait until it finishes loading.
3. Open Termux and run:

   ```sh
   su -c "sh '/storage/emulated/0/Download/FexzdClient/run-android.sh'"
   ```

Root is required. The launcher searches for a running IL2CPP/Unity process whose command line contains `scarybaboon` or `scary baboon`. If that does not uniquely identify the game, it falls back to the only running IL2CPP process.

## If automatic detection fails

Find the process:

```sh
su -c 'ps -A | grep -i baboon'
```

Then provide either its PID or exact package/process name:

```sh
su -c "sh '/storage/emulated/0/Download/FexzdClient/run-android.sh' --pid 12345"
```

```sh
su -c "sh '/storage/emulated/0/Download/FexzdClient/run-android.sh' --target exact.package.name"
```

For diagnostic logs, add `--foreground`. Fully restart Scary Baboon before injecting again.

## Rebuild after editing

On a computer with Node.js:

```sh
npm install
npm run check
```

The editable menu source is `fexzd_menu.ts`; the generated combined agent is `android/agent.js`.
