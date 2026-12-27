#!/bin/bash
set -eu
cd "$(dirname "$0")"
W=${W:-../../work}
export PATH="$W/android-14:/opt/homebrew/opt/openjdk@17/bin:$PATH"
J="$W/android-34/android.jar"
mkdir -p "$W/classes"
javac -source 8 -target 8 -classpath "$J" -d "$W/classes" *.java
d8 --lib "$J" --min-api 26 --output "$W" "$W"/classes/studio/shiyun/earth/*.class
aapt package -f -M AndroidManifest.xml -S res -I "$J" -A assets -F "$W/base.apk"
(cd "$W"; zip -q -0 base.apk classes.dex)
zipalign -f 4 "$W/base.apk" "$W/aligned.apk"
test -f "$W/dev.jks" || keytool -genkeypair -keystore "$W/dev.jks" -storepass android -keypass android -alias earth -keyalg RSA -validity 10000 -dname CN=Earth
apksigner sign --ks "$W/dev.jks" --ks-pass pass:android --out ../Earth.apk "$W/aligned.apk"
apksigner verify ../Earth.apk
