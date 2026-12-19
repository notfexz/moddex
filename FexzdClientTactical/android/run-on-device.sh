#!/system/bin/sh
# Run FexzdClient for Tactical Tag directly on a rooted ARM64 Android/Quest device.

set -u

GAME_NAME="Tactical Tag"
PROCESS_PATTERN="com.tacticalV28|tactical"
RUNTIME_DIR="/data/local/tmp/.syshelper"
TARGET=""
TARGET_PID=""
RUNTIME="qjs"
FOREGROUND=0
FORCE=0

usage() {
    cat <<'EOF'
Usage: sh android/run-on-device.sh [options]

Options:
  --target PACKAGE   Exact Android process/package name
  --pid PID          Exact game process ID
  --runtime NAME     Frida JavaScript runtime: qjs or v8 (default: qjs)
  --foreground       Keep the injector attached and show logs
  --force            Bypass the duplicate-process guard
  -h, --help         Show this help

Normal launch from Termux:
  su -c "sh '$PWD/run-android.sh'"
EOF
}

while [ "$#" -gt 0 ]; do
    case "$1" in
        --target) shift; [ "$#" -gt 0 ] || exit 2; TARGET="$1" ;;
        --pid) shift; [ "$#" -gt 0 ] || exit 2; TARGET_PID="$1" ;;
        --runtime) shift; [ "$#" -gt 0 ] || exit 2; RUNTIME="$1" ;;
        --foreground) FOREGROUND=1 ;;
        --force) FORCE=1 ;;
        -h|--help) usage; exit 0 ;;
        *) echo "[!] Unknown option: $1" >&2; usage >&2; exit 2 ;;
    esac
    shift
done

case "$RUNTIME" in qjs|v8) ;; *) echo "[!] Use --runtime qjs or v8." >&2; exit 2 ;; esac
if [ "$(id -u 2>/dev/null || echo unknown)" != "0" ]; then
    echo "[!] Root is required. Run this through su -c." >&2
    exit 1
fi

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" 2>/dev/null && pwd)
SOURCE_INJECTOR="$SCRIPT_DIR/vendor/frida-inject"
SOURCE_AGENT="$SCRIPT_DIR/agent.js"
SOURCE_HASH="$SCRIPT_DIR/vendor/frida-inject.sha256"
INJECTOR="$RUNTIME_DIR/.sysd"
AGENT="$RUNTIME_DIR/.sysd.js"
STATE_FILE="$RUNTIME_DIR/.pid"

case "$(getprop ro.product.cpu.abi 2>/dev/null || true)" in arm64-v8a|aarch64|"") ;; *) echo "[!] This build requires ARM64 Android." >&2; exit 1 ;; esac
[ -f "$SOURCE_INJECTOR" ] && [ -f "$SOURCE_AGENT" ] || { echo "[!] Package is incomplete." >&2; exit 1; }

if command -v sha256sum >/dev/null 2>&1 && [ -f "$SOURCE_HASH" ]; then
    EXPECTED=$(sed -n '1{s/[[:space:]].*$//;p;}' "$SOURCE_HASH")
    ACTUAL=$(sha256sum "$SOURCE_INJECTOR" | sed 's/[[:space:]].*$//')
    [ "$EXPECTED" = "$ACTUAL" ] || { echo "[!] frida-inject failed its integrity check." >&2; exit 1; }
fi

has_il2cpp() { [ -r "/proc/$1/maps" ] && grep -q 'libil2cpp\.so' "/proc/$1/maps" 2>/dev/null; }
add_candidate() {
    case " $CANDIDATES " in *" $1 "*) ;; *) CANDIDATES="$CANDIDATES $1"; CANDIDATE_COUNT=$((CANDIDATE_COUNT + 1)) ;; esac
}

if [ -n "$TARGET_PID" ]; then
    case "$TARGET_PID" in *[!0-9]*|"") echo "[!] --pid must be numeric." >&2; exit 2 ;; esac
    [ -d "/proc/$TARGET_PID" ] || { echo "[!] PID $TARGET_PID is not running." >&2; exit 1; }
    PID="$TARGET_PID"
elif [ -n "$TARGET" ]; then
    PID=""
    for candidate in $(pidof "$TARGET" 2>/dev/null || true); do
        if has_il2cpp "$candidate"; then PID="$candidate"; break; fi
        [ -n "$PID" ] || PID="$candidate"
    done
    [ -n "$PID" ] || { echo "[!] Process '$TARGET' is not running." >&2; exit 1; }
else
    CANDIDATES=""
    CANDIDATE_COUNT=0
    for procdir in /proc/[0-9]*; do
        candidate=${procdir#/proc/}
        [ -r "$procdir/cmdline" ] || continue
        cmdline=$(tr '\000' ' ' < "$procdir/cmdline" 2>/dev/null || true)
        case "$cmdline" in *frida-inject*|*frida-server*|*run-on-device.sh*|*run-android.sh*|*.sysd*) continue ;; esac
        if printf '%s\n' "$cmdline" | grep -Eqi "$PROCESS_PATTERN" && has_il2cpp "$candidate"; then
            add_candidate "$candidate"
        fi
    done
    if [ "$CANDIDATE_COUNT" -eq 0 ]; then
        for procdir in /proc/[0-9]*; do
            candidate=${procdir#/proc/}
            has_il2cpp "$candidate" && add_candidate "$candidate"
        done
    fi
    if [ "$CANDIDATE_COUNT" -ne 1 ]; then
        echo "[!] Could not uniquely identify the $GAME_NAME Unity process." >&2
        [ "$CANDIDATE_COUNT" -gt 0 ] && echo "    Candidate PIDs:$CANDIDATES" >&2
        echo "    Find it with: su -c 'ps -A | grep -i tactical'" >&2
        echo "    Then rerun with --pid NUMBER or --target PACKAGE." >&2
        exit 1
    fi
    PID=$(printf '%s\n' "$CANDIDATES" | sed 's/^ *//')
fi

if [ "$FORCE" -eq 0 ] && [ -f "$STATE_FILE" ] && [ "$(cat "$STATE_FILE" 2>/dev/null || true)" = "$PID" ]; then
    echo "[!] PID $PID was already injected. Restart $GAME_NAME or use --force." >&2
    exit 1
fi

rm -rf /data/local/tmp/fexzdclient 2>/dev/null || true
mkdir -p "$RUNTIME_DIR" || exit 1
cp "$SOURCE_INJECTOR" "$INJECTOR.tmp" && mv "$INJECTOR.tmp" "$INJECTOR"
cp "$SOURCE_AGENT" "$AGENT.tmp" && mv "$AGENT.tmp" "$AGENT"
chmod 700 "$INJECTOR"
chmod 600 "$AGENT"
command -v restorecon >/dev/null 2>&1 && restorecon "$INJECTOR" "$AGENT" >/dev/null 2>&1 || true

echo "[*] $GAME_NAME process: PID $PID"
echo "[*] Injector: Frida 17.18.0, Android ARM64"
if [ "$FOREGROUND" -eq 1 ]; then
    echo "[*] Foreground mode: press Ctrl-C to detach."
    exec "$INJECTOR" -p "$PID" -s "$AGENT" -R "$RUNTIME"
fi
if "$INJECTOR" -p "$PID" -s "$AGENT" -R "$RUNTIME" -e; then
    printf '%s\n' "$PID" > "$STATE_FILE"
    echo "[+] FexzdClient injected into $GAME_NAME."
else
    status=$?
    echo "[!] Injection failed with exit code $status; retry with --foreground." >&2
    exit "$status"
fi
