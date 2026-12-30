#!/bin/sh
# Oyunun dosyalarını deneme sayfasına kopyalar; oyna.js ve index.html sayfanın kendisidir.
S=/home/user/kilic-ustasi-arena/v2; D=$(dirname "$0")
rm -rf "$D/js/core" "$D/js/view" "$D/js/shell"; mkdir -p "$D/js/shell" "$D/css" "$D/fonts"
cp -r $S/js/core $S/js/view "$D/js/"
for f in fight lobby workshop settings lore practice; do cp $S/js/$f.js "$D/js/"; done
for f in audio input quality config ui icons screens feel back fight-screen home-screen road-screen forge-screen mastery-screen side-screens; do cp $S/js/shell/$f.js "$D/js/shell/"; done
cp $S/css/*.css "$D/css/"; cp $S/fonts/* "$D/fonts/"
