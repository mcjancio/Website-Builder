#!/usr/bin/env bash
# Builds both packages of maciej-jankowski.com: FTP (Apache/LiteSpeed) and Hostilo.
# INDEX=1 keeps the Hostilo pages indexable (default: noindex, it is a demo).
set -euo pipefail
OUT=$(cd "$(dirname "$0")" && pwd)
SRC="$OUT/../sites/maciej-jankowski.com"

cd "$SRC"
rm -f "$OUT/maciej-jankowski-ftp.zip"
zip -qr -X "$OUT/maciej-jankowski-ftp.zip" . -x README.md

H=$(mktemp -d); trap 'rm -rf "$H"' EXIT
cp -r fonts img styles.css favicon.ico favicon.png index.html "$H/"
for p in meeting kalendarz meet; do
  sed -e 's#href="\.\./"#href="/"#g' -e 's#\.\./meeting/#/meeting#g' -e 's#\.\./#./#g' "$p/index.html" > "$H/$p.html"
done
sed -i -e 's#href="meeting/"#href="/meeting"#' -e 's#imagesrcset="img/#imagesrcset="assets/img/#; s#, img/hero-#, assets/img/hero-#g' "$H/index.html"
[ "${INDEX:-0}" = 1 ] || sed -i 's#<meta name="robots" content="[^"]*">#<meta name="robots" content="noindex,follow">#' "$H"/*.html
cd "$H"
rm -f "$OUT/maciej-jankowski-hostilo.zip"
zip -qr -X "$OUT/maciej-jankowski-hostilo.zip" .
