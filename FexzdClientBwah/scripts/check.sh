#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
cd "$ROOT_DIR"
bash -n scripts/build-agent.sh
sh -n run-android.sh
sh -n android/run-on-device.sh
grep -q '\.syshelper' android/run-on-device.sh
grep -q '\.sysd' android/run-on-device.sh
node --check android/agent.js
test -s android/agent.js
test -x android/vendor/frida-inject
file android/vendor/frida-inject | grep -q 'ARM aarch64'
EXPECTED=$(cut -d' ' -f1 android/vendor/frida-inject.sha256)
ACTUAL=$(sha256sum android/vendor/frida-inject | cut -d' ' -f1)
test "$EXPECTED" = "$ACTUAL"
grep -q 'globalThis.Il2Cpp = Il2Cpp' android/agent.js
grep -q 'FexzdClient for Bwah' android/agent.js
grep -q 'Crash Gun' android/agent.js
grep -q 'menuOpenByButton' android/agent.js
grep -q 'Intro animation started' android/agent.js
grep -q 'FexzdClient</b>' android/agent.js
grep -q '0.012, 0.09, 0.03' android/agent.js
grep -q 'Kill Gun' android/agent.js
grep -q 'Kick All' android/agent.js
grep -q 'Kill All' android/agent.js
grep -q 'Anticheat Bypass' android/agent.js
grep -q 'PlayFab' android/agent.js
grep -q 'Create Bot' android/agent.js
grep -q 'PLAYFAB_BOT_LIMIT = 3' android/agent.js
grep -q 'PlayFab bot created' android/agent.js
grep -q 'fexzdInstallStealth' android/agent.js
grep -q 'Stealth hooks installed' android/agent.js
grep -q 'Anticheat check methods patched' android/agent.js
grep -q 'Java package hiding installed' android/agent.js
grep -q 'TracerPid' android/agent.js
grep -q 'Infinite Gold' android/agent.js
grep -q 'VIP Room' android/agent.js
grep -q 'Staff Room' android/agent.js
grep -q 'Buy All Shop Items' android/agent.js
grep -q 'Spawn Items' android/agent.js
grep -q 'Crash All' android/agent.js
grep -q 'Made with Freebuff' android/agent.js
grep -q 'notfexz.github.io/fexzdclient' android/agent.js
grep -q 'notfexz.github.io' android/agent.js
grep -q 'stripes.lol/fexz' android/agent.js
grep -q 'Based on Stripes BWAH menu' android/agent.js
grep -q 'OpenURL' android/agent.js
grep -q 'referenceCollider.method("set_isTrigger").invoke(true)' android/agent.js
if grep -q 'Gore Spam' android/agent.js; then
  printf '%s\n' 'Gore Spam should not be in the Bwah menu.' >&2
  exit 1
fi
if grep -q 'Anti Monster' android/agent.js; then
  printf '%s\n' 'Anti Monster should not be in the Bwah menu.' >&2
  exit 1
fi
if grep -q 'ScaryBaboon' android/agent.js; then
  printf '%s\n' 'Scary Baboon classes should not be in the Bwah menu.' >&2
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
printf '%s\n' 'All FexzdClient checks passed.'
