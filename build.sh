#!/bin/bash
set -eu
cd "$(dirname "$0")"
node build.mjs
W=${W:-"$PWD/.local"}
OUT=${OUT:-"$PWD/.build/Earth.apk"}
TMP="$PWD/.build"
TOOLS=${ANDROID_TOOLS:-"$W/android-14"}
export PATH="$TOOLS:/opt/homebrew/opt/openjdk@17/bin:$PATH"
J=${ANDROID_JAR:-"$W/android-34/android.jar"}
mkdir -p "$TMP/classes" "$W" "$(dirname "$OUT")"
test -f "$J" || { echo "Set ANDROID_JAR to the Android 34 platform jar"; exit 1; }
javac -source 8 -target 8 -classpath "$J" -d "$TMP/classes" *.java
d8 --lib "$J" --min-api 26 --output "$TMP" "$TMP"/classes/studio/shiyun/earth/*.class
aapt package -f -M AndroidManifest.xml -S res -I "$J" -A assets -F "$TMP/base.apk"
(cd "$TMP"; zip -q -0 base.apk classes.dex)
zipalign -f 4 "$TMP/base.apk" "$TMP/aligned.apk"
test -f "$W/dev.jks" || keytool -genkeypair -keystore "$W/dev.jks" -storepass android -keypass android -alias earth -keyalg RSA -validity 10000 -dname CN=Earth
apksigner sign --ks "$W/dev.jks" --ks-pass pass:android --out "$OUT" "$TMP/aligned.apk"
apksigner verify "$OUT"
