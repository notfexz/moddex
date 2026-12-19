#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

BUILD_TOOLS="${BUILD_TOOLS:-/opt/android-sdk/build-tools/37.0.0}"
ANDROID_JAR="${ANDROID_JAR:-/home/drake/Unity/Hub/Editor/2022.3.62f2/Editor/Data/PlaybackEngines/AndroidPlayer/SDK/platforms/android-34/android.jar}"
KEYSTORE="fexzdinject.keystore"
KEY_ALIAS="fexzdinject"
KEY_PASS="fexzdinject"

if [ ! -f "$ANDROID_JAR" ]; then
    echo "android.jar not found: $ANDROID_JAR" >&2
    exit 1
fi

if [ ! -f "$KEYSTORE" ]; then
    keytool -genkeypair -keystore "$KEYSTORE" -alias "$KEY_ALIAS" \
        -storepass "$KEY_PASS" -keypass "$KEY_PASS" \
        -keyalg RSA -keysize 2048 -validity 10000 \
        -dname "CN=FexzdInject, O=Fexzd, C=US" >/dev/null
fi

rm -rf build
mkdir -p build/classes build/dex

"$BUILD_TOOLS/aapt2" link \
    -o build/base.apk \
    --manifest AndroidManifest.xml \
    -I "$ANDROID_JAR" \
    --min-sdk-version 26 \
    --target-sdk-version 34

javac -source 8 -target 8 -Xlint:-options \
    -bootclasspath "$ANDROID_JAR" \
    -d build/classes \
    src/com/fexzd/inject/MainActivity.java

"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 26 \
    --output build/dex \
    $(find build/classes -name '*.class')

cp build/base.apk build/unsigned.apk
(cd build/dex && zip -q -j ../unsigned.apk classes.dex)

"$BUILD_TOOLS/zipalign" -f 4 build/unsigned.apk build/aligned.apk

"$BUILD_TOOLS/apksigner" sign \
    --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" \
    --ks-pass "pass:$KEY_PASS" --key-pass "pass:$KEY_PASS" \
    --out ../FexzdInject.apk build/aligned.apk

"$BUILD_TOOLS/apksigner" verify ../FexzdInject.apk
ls -l ../FexzdInject.apk
