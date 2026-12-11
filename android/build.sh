#!/usr/bin/env bash
# Builds Share-to-Swiggy.apk without Gradle: aapt2, javac, d8, zipalign and apksigner, run by hand.
# Needs Android build-tools 35.0.1 and platform 35 (TOOLS) and a JDK 17+ (JAVA_HOME).
# SERVER is the laptop address the app starts with; it can be changed in the app.
set -euo pipefail
cd "$(dirname "$0")"

TOOLS=${TOOLS:-../../tools}
BT=$TOOLS/sdk-bt/android-15
JAR=$TOOLS/sdk-pf/android-35/android.jar
JAVA_HOME=${JAVA_HOME:-/c/Users/User/.jdks/openjdk-22.0.1}
KEY=$(sed -n 's/^ACCESS_KEY=//p' ../.env 2>/dev/null | tr -d '
')
SERVER=${SERVER:-$(node -e "const a=Object.values(require('os').networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal);console.log('http://'+(a?a.address:'192.168.1.2')+':3000/')")${KEY:+?key=$KEY}}

rm -rf build && mkdir -p build/gen build/classes build/dex res/mipmap-xxxhdpi
cp ../public/icon-192.png res/mipmap-xxxhdpi/ic_launcher.png
mkdir -p assets/fonts && cp ../public/fonts/*.woff2 assets/fonts/  # the app's own pages use the web app's face
printf 'package com.sharetoswiggy.app;\n\nfinal class Defaults {\n    static final String SERVER = "%s";\n}\n' "$SERVER" > build/gen/Defaults.java

"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/unsigned.apk -I "$JAR" --manifest AndroidManifest.xml --java build/gen -A assets \
  --min-sdk-version 30 --target-sdk-version 34 --version-code 4 --version-name 2.0 build/res.zip
# core-lambda-stubs.jar lets javac compile lambdas against android.jar (";" is the Windows path separator).
"$JAVA_HOME/bin/javac" -source 8 -target 8 -Xlint:-options -encoding UTF-8 -bootclasspath "$JAR;$BT/core-lambda-stubs.jar" \
  -d build/classes $(find src build/gen -name '*.java')
"$JAVA_HOME/bin/java" -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 30 --lib "$JAR" \
  --output build/dex $(find build/classes -name '*.class')
# Rewrite the zip with the code added (appending to aapt2's zip in place corrupted a stored asset).
python -I - build/unsigned.apk build/dex/classes.dex <<'EOF'
import sys, zipfile
src, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(src) as z:
    entries = [(i, z.read(i.filename)) for i in z.infolist()]
with zipfile.ZipFile(src, 'w') as out:
    for info, data in entries:
        copy = zipfile.ZipInfo(info.filename, date_time=info.date_time)
        copy.compress_type = info.compress_type  # resources.arsc and fonts stay stored, as aapt2 made them
        copy.external_attr = info.external_attr
        out.writestr(copy, data)
    out.write(dex, 'classes.dex', zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(src) as z:
    bad = z.testzip()
    if bad: sys.exit(f'corrupt entry after packing: {bad}')
EOF
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk

# The signing key stays on this laptop: every update has to be signed with the same one.
if [ ! -f release.jks ]; then
  head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' > keystore.pass
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore release.jks -storetype PKCS12 -alias app -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Share to Swiggy" -storepass:file keystore.pass -keypass:file keystore.pass
fi
"$JAVA_HOME/bin/java" -jar "$BT/lib/apksigner.jar" sign --v2-signing-enabled true --ks release.jks --ks-pass file:keystore.pass --ks-key-alias app \
  --out build/Share-to-Swiggy.apk build/aligned.apk
"$JAVA_HOME/bin/java" -jar "$BT/lib/apksigner.jar" verify build/Share-to-Swiggy.apk
echo "Built android/build/Share-to-Swiggy.apk (laptop address $SERVER)"
