#!/bin/sh
# cần: aapt, dalvik-exchange, zipalign, apksigner, android.jar, JDK
set -e
J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out && mkdir -p out/cls out/gen
aapt package -f -M AndroidManifest.xml -S res -I $J -m -J out/gen -F out/raw.apk
javac -nowarn --release 8 -encoding utf-8 -cp $J -d out/cls src/app/ronin/*.java out/gen/app/ronin/R.java
dalvik-exchange --dex --output=out/classes.dex out/cls
(cd out && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 out/raw.apk out/aligned.apk
[ -f ronin.keystore ] || keytool -genkeypair -keystore ronin.keystore -storepass ronin123 -keypass ronin123 -alias ronin -keyalg RSA -keysize 2048 -validity 10000 -dname CN=Ronin 2>/dev/null
apksigner sign --ks ronin.keystore --ks-pass pass:ronin123 --out RoninShare.apk out/aligned.apk
cp RoninShare.apk ../public/RoninShare.apk
