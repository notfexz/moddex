#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
cd "$ROOT_DIR"
bash -n scripts/build-agent.sh
sh -n run-android.sh
sh -n android/run-on-device.sh
grep -q '\.syshelper' android/run-on-device.sh
grep -q '\.sysd' android/run-on-device.sh
grep -q 'com.tacticalV28|tactical' android/run-on-device.sh
grep -q 'GAME_PACKAGE="com.tacticalV28"' android/run-on-device.sh
grep -q 'frida -U -f com.tacticalV28 -l android' run.bat
grep -q 'ModdexTactical.log' android/agent.js
grep -q 'Input backend' android/agent.js
grep -q 'Startup error' android/agent.js
node --check android/agent.js
test -s android/agent.js
test -x android/vendor/frida-inject
file android/vendor/frida-inject | grep -q 'ARM aarch64'
EXPECTED=$(cut -d' ' -f1 android/vendor/frida-inject.sha256)
ACTUAL=$(sha256sum android/vendor/frida-inject | cut -d' ' -f1)
test "$EXPECTED" = "$ACTUAL"
grep -q 'globalThis.Il2Cpp = Il2Cpp' android/agent.js
grep -q 'Moddex Tactical Tag CLI' android/agent.js
grep -q 'menuOpenByButton' android/agent.js
grep -q 'Intro animation started' android/agent.js
grep -q 'Moddex Tactical Tag CLI</b>' android/agent.js
grep -q '0.012, 0.09, 0.03' android/agent.js
grep -q 'Give All Cosmetics' android/agent.js
grep -q 'Infinite Shiny Rocks' android/agent.js
grep -q 'giveAllCosmetics' android/agent.js
grep -q 'applyShinyRocks' android/agent.js
grep -q 'PlayFab' android/agent.js
grep -q 'Create Bot' android/agent.js
grep -q 'PLAYFAB_BOT_LIMIT = 3' android/agent.js
grep -q 'PlayFab bot created' android/agent.js
grep -q 'moddexInstallStealth' android/agent.js
grep -q 'Stealth hooks installed' android/agent.js
grep -q 'Anticheat check methods patched' android/agent.js
grep -q 'Java package hiding installed' android/agent.js
grep -q 'TracerPid' android/agent.js
grep -q 'Anticheat Bypass' android/agent.js
grep -q 'Kick All' android/agent.js
grep -q 'Mosa Speed' android/agent.js
grep -q 'enableMosaSpeed' android/agent.js
grep -q 'applyMosaSpeed' android/agent.js
grep -q 'Pull Mod' android/agent.js
grep -q 'applyPullMod' android/agent.js
grep -q 'Replay Editor' android/agent.js
grep -q 'Record Replay' android/agent.js
grep -q 'Recording started' android/agent.js
grep -q 'moddexreplay' android/agent.js
grep -q 'moddex-replay' android/agent.js
grep -q 'notfexz.github.io/moddexclient/replay' android/agent.js
grep -q 'Made with Freebuff' android/agent.js
grep -q 'notfexz.github.io/moddexclient' android/agent.js
grep -q 'notfexz.github.io' android/agent.js
grep -q 'stripes.lol/fexz' android/agent.js
grep -q 'Made for Tactical Tag' android/agent.js
grep -q 'OpenURL' android/agent.js
grep -q 'referenceCollider.method("set_isTrigger").invoke(true)' android/agent.js
grep -q 'FindObjectsOfType' android/agent.js
if grep -q 'Gore Spam' android/agent.js; then
  printf '%s\n' 'Gore Spam should not be in the Tactical Tag menu.' >&2
  exit 1
fi
if grep -q 'Anti Monster' android/agent.js; then
  printf '%s\n' 'Anti Monster should not be in the Tactical Tag menu.' >&2
  exit 1
fi
if grep -q -i 'vip' android/agent.js; then
  printf '%s\n' 'VIP features should not be in the Tactical Tag menu.' >&2
  exit 1
fi
if grep -E -q 'Kill Gun|Kill All|killGun|killAll|killHit|killPlayer' android/agent.js; then
  printf '%s\n' 'Killing features should not be in the Tactical Tag menu.' >&2
  exit 1
fi
if grep -q 'ScaryBaboon' android/agent.js; then
  printf '%s\n' 'Scary Baboon classes should not be in the Tactical Tag menu.' >&2
  exit 1
fi
if grep -q 'PlayerBwah\|Enver\.GardenGame' android/agent.js; then
  printf '%s\n' 'Bwah classes should not be in the Tactical Tag menu.' >&2
  exit 1
fi
if grep -q 'menuScale = 0.5' android/agent.js; then
  printf '%s\n' 'Half-scale override is still present.' >&2
  exit 1
fi
if grep -Eq 'createRoundedObject|menuBackground2|button2' android/agent.js; then
  printf '%s\n' 'Decorative or rounded geometry is still present.' >&2
  exit 1
fi
printf '%s\n' 'All Moddex Tactical Tag checks passed.'
