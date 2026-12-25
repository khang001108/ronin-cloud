#!/bin/sh
# cần JDK 17 và biến PG trỏ tới proguard.jar
set -e
rm -rf out && mkdir -p out/stub out/cls
javac -nowarn --release 7 -encoding utf-8 -d out/stub $(find stub -name '*.java')
javac -nowarn --release 7 -encoding utf-8 -cp out/stub -d out/cls src/Ronin.java
cp icon.png out/cls/
jar cfm out/raw.jar manifest.txt -C out/cls .
JH=$(dirname $(dirname $(readlink -f $(which javac))))
java -jar "$PG" -injars out/raw.jar -outjars RoninShare.jar -libraryjars out/stub -libraryjars "$JH/jmods/java.base.jmod(!**.jar;!module-info.class)" -microedition -target 1.3 -dontshrink -dontoptimize -dontobfuscate -dontwarn -keep 'class ** {*;}'
