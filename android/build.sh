#!/bin/bash
# Builds a signed APK without Gradle. Needs JDK 17+, Android SDK build-tools and platform 37.
#   JAVA_HOME, ANDROID_SDK (default ~/Android/Sdk), KEYSTORE + KEYSTORE_ENV (file with KEY_ALIAS, STORE_PASSWORD, KEY_PASSWORD)
set -e
cd "$(dirname "$0")"
ANDROID_SDK=${ANDROID_SDK:-$HOME/Android/Sdk}
[ -n "$JAVA_HOME" ] && export PATH=$JAVA_HOME/bin:$PATH
BT=${BUILD_TOOLS:-$ANDROID_SDK/build-tools/37.0.0}
AJ=${ANDROID_JAR:-$ANDROID_SDK/platforms/android-37.0/android.jar}
VER=${VER:-1.0.0}; CODE=${CODE:-1}
rm -rf build && mkdir -p build/gen build/classes build/dex
$BT/aapt2 compile --dir res -o build/res.zip
$BT/aapt2 link -I $AJ --manifest AndroidManifest.xml -A assets --java build/gen \
  --min-sdk-version 29 --target-sdk-version 34 --version-code $CODE --version-name $VER \
  -o build/base.apk build/res.zip
javac -source 11 -target 11 -nowarn -classpath $AJ -d build/classes $(find src build/gen -name '*.java') 2>&1 | grep -v "warning" || true
$BT/d8 --lib $AJ --min-api 29 --release --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk
(cd build/dex && zip -q ../unsigned.apk classes.dex)
$BT/zipalign -f -p 4 build/unsigned.apk build/aligned.apk
set -a; . "${KEYSTORE_ENV:?set KEYSTORE_ENV}"; set +a
$BT/apksigner sign --ks "${KEYSTORE:?set KEYSTORE}" --ks-key-alias "$KEY_ALIAS" \
  --ks-pass env:STORE_PASSWORD --key-pass env:KEY_PASSWORD --out ../Atlas-$VER.apk build/aligned.apk
$BT/apksigner verify ../Atlas-$VER.apk && echo BUILD_OK
