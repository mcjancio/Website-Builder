#!/usr/bin/env bash
# Builds both packages of maciej-jankowski.com: FTP (Apache/LiteSpeed + PHP) and Hostilo.
# INDEX=1 keeps the Hostilo pages indexable (default: noindex, it is a demo).
set -euo pipefail
OUT=$(cd "$(dirname "$0")" && pwd)
SRC="$OUT/../sites/maciej-jankowski.com"
TOKEN=${TOKEN:-30ce69b694b016c85f729b2d38521674}   # public by design, works only on its own site
SITE_URL=${SITE_URL:-https://maciej-jankowski-demo.hostilo.page}

cd "$SRC"
rm -f "$OUT/maciej-jankowski-ftp.zip"
zip -qr -X "$OUT/maciej-jankowski-ftp.zip" . -x README.md

H=$(mktemp -d); trap 'rm -rf "$H"' EXIT
cp -r fonts img styles.css favicon.ico favicon.png index.html "$H/"
for p in meeting kalendarz; do
  sed -e 's#href="\.\./"#href="/"#g' -e 's#href="\.\./\(meeting\|kalendarz\)/"#href="/\1"#g' -e 's#\.\./#./#g' "$p/index.html" > "$H/$p.html"
done
sed -i "s#<form \(.*\) action=\"[^\"]*formularz.php\" method=\"POST\">#<form \1 action=\"https://hostilo.app/api_form.php\" method=\"POST\">\n        <input type=\"hidden\" name=\"site_token\" value=\"$TOKEN\">\n        <input type=\"hidden\" name=\"_next\" value=\"$SITE_URL/meeting\#wyslano\">#; /FTP version:/d" "$H/meeting.html"
sed -i -e 's#href="meeting/"#href="/meeting"#' -e 's#imagesrcset="img/#imagesrcset="assets/img/#; s#, img/hero-#, assets/img/hero-#g' "$H/index.html"
[ "${INDEX:-0}" = 1 ] || sed -i 's#<meta name="robots" content="[^"]*">#<meta name="robots" content="noindex,follow">#' "$H"/*.html
cd "$H"
rm -f "$OUT/maciej-jankowski-hostilo.zip"
zip -qr -X "$OUT/maciej-jankowski-hostilo.zip" .
