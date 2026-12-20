#!/usr/bin/env bash
# Version de développement Android (Git Bash) : APK pour téléphone (arm64) et émulateur (x86_64).
# Compilée depuis une copie à chemin court : sous Windows, les outils C++ refusent les chemins de
# plus de 260 caractères. À refaire seulement après un module natif ou un changement d'app.json.
# `release` en argument : version optimisée, sans Metro, pour juger la vraie fluidité.
# Version autonome, sur l'API en ligne : EXPO_PUBLIC_API_URL=https://… bash scripts/build-android.sh release
set -eo pipefail
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-$(cygpath -m "$LOCALAPPDATA")/Android/Sdk}"
export JAVA_HOME="${JAVA_HOME:-C:/Program Files/Android/Android Studio/jbr}"
BUILD="C:/armoni-build"
VARIANT="${1:-debug}"
SRC="$(cygpath -w "$PWD")"

mkdir -p "$BUILD"
# robocopy : moins de 8 = réussi. Rien n'est supprimé dans la copie : le cache de compilation reste.
MSYS_NO_PATHCONV=1 robocopy . "$BUILD" /E \
  /XD .git .expo .cxx "$SRC\\android" "$SRC\\ios" /XF expo.log /NFL /NDL /NJH /NJS /NP /MT:16 || [ $? -lt 8 ]
cd "$BUILD"
CI=1 npx expo prebuild --platform android --no-install
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
# Version release d'essai : l'API locale est en http, refusé par défaut hors développement.
API_URL="${EXPO_PUBLIC_API_URL:-$(sed -nE 's/^EXPO_PUBLIC_API_URL="?([^"]*)"?.*/\1/p' .env)}"
if [ "$VARIANT" = release ] && [[ "$API_URL" == http://* ]]; then
  sed -i 's/<application /<application android:usesCleartextTraffic="true" /' android/app/src/main/AndroidManifest.xml
fi
cd android
./gradlew -I ../scripts/short-paths.gradle "app:assemble${VARIANT^}" -PreactNativeArchitectures=arm64-v8a,x86_64 --console=plain
echo "APK : C:\\armoni-build\\android\\app\\build\\outputs\\apk\\$VARIANT\\app-$VARIANT.apk"
