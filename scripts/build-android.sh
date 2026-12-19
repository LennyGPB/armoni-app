#!/usr/bin/env bash
# Version de développement Android (Git Bash) : APK pour téléphone (arm64) et émulateur (x86_64).
# Compilée depuis une copie à chemin court : sous Windows, les outils C++ refusent les chemins de
# plus de 260 caractères. À refaire seulement après un module natif ou un changement d'app.json.
set -eo pipefail
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-$(cygpath -m "$LOCALAPPDATA")/Android/Sdk}"
export JAVA_HOME="${JAVA_HOME:-C:/Program Files/Android/Android Studio/jbr}"
BUILD="C:/armoni-build"
SRC="$(cygpath -w "$PWD")"

mkdir -p "$BUILD"
# robocopy : moins de 8 = réussi. Rien n'est supprimé dans la copie : le cache de compilation reste.
MSYS_NO_PATHCONV=1 robocopy . "$BUILD" /E \
  /XD .git .expo .cxx "$SRC\\android" "$SRC\\ios" /XF expo.log /NFL /NDL /NJH /NJS /NP /MT:16 || [ $? -lt 8 ]
cd "$BUILD"
CI=1 npx expo prebuild --platform android --no-install
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
cd android
./gradlew -I ../scripts/short-paths.gradle app:assembleDebug -PreactNativeArchitectures=arm64-v8a,x86_64 --console=plain
echo "APK : C:\\armoni-build\\android\\app\\build\\outputs\\apk\\debug\\app-debug.apk"
