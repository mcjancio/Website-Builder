# maciej-jankowski.com — wersja statyczna

Statyczna wersja strony (wcześniej WordPress + Elementor). Zwykły HTML i CSS, bez PHP i bez bazy.

## Struktura

| Plik / katalog | Opis |
|---|---|
| `index.html` | Strona główna (biogram, LinkedIn, firmy i projekty, przycisk do kalendarza) |
| `meeting/` | „Porozmawiajmy o współpracy” – kalendarz rezerwacji Google, ten sam co na wpaas.pl |
| `meet/`, `kalendarz/` | Przekierowania na `/meeting/` (dla hostingów bez `.htaccess`) |
| `styles.css` | Wspólne style |
| `fonts/` | Urbanist + Mulish (variable woff2, lokalnie – bez Google Fonts / RODO-friendly) |
| `img/` | Zdjęcie hero w AVIF/WebP/JPG (640/1024/1920), obraz OG, ikony |
| `.htaccess` | HTTPS + www, przekierowania starych adresów WP, nagłówki bezpieczeństwa, cache |
| `404.html`, `robots.txt`, `sitemap.xml` | Standard SEO |

## Wdrożenie na obecny hosting (FTP / menedżer plików)

Paczka: `dist/maciej-jankowski-ftp.zip`.

1. Zrób kopię zapasową WordPressa (pliki + baza).
2. Usuń z katalogu domeny pliki WordPressa (`wp-admin`, `wp-content`, `wp-includes`, `wp-*.php`, `index.php`, `xmlrpc.php`, stary `.htaccess`). Zostaw `.well-known`, jeśli jest.
3. Wgraj zawartość paczki, razem z ukrytym `.htaccess`, i wyczyść cache LiteSpeed.
4. Sprawdź `/`, `/meeting/` (kalendarz, także na telefonie), `/meet`, `/kalendarz` i nieistniejący adres (404).

Powrót do poprzedniej wersji: przywróć pliki z kopii. Bazy nie trzeba ruszać, dopóki jej nie usuniesz.

## Wdrożenie na Hostilo.app

Paczka: `dist/maciej-jankowski-hostilo.zip`. Podstrony demo mają `noindex`; wersję do indeksowania zbuduje `INDEX=1 bash dist/build.sh`.

## Budowanie paczek

`bash dist/build.sh` z katalogu głównego repozytorium.

## Edycja treści

Tekst biogramu jest w `index.html` w sekcji `<div class="bio">`. Link do LinkedIn występuje w `index.html` i w stopkach podstron.
