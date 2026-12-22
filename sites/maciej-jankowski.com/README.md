# maciej-jankowski.com — wersja statyczna

Statyczna wersja strony (wcześniej WordPress + Elementor). Zwykły HTML i CSS. Jedyny skrypt PHP wysyła formularz spotkań.

## Struktura

| Plik / katalog | Opis |
|---|---|
| `index.html` | Strona główna (biogram, LinkedIn, firmy i projekty, przycisk do formularza spotkań) |
| `meeting/` | „Porozmawiajmy o współpracy” – formularz z propozycją terminu |
| `kalendarz/` | Druga strona z kalendarzem Zencal (slug `lets-talk-about-your-business`), `noindex`, link pod formularzem |
| `formularz.php` | Wysyłka formularza e-mailem (tylko wersja FTP) |
| `formularz-ustawienia.php` | **Adres odbiorcy – do uzupełnienia przed wdrożeniem** |
| `meet/` | Przekierowanie `/meet` → `/meeting/` (dla hostingów bez `.htaccess`) |
| `styles.css` | Wspólne style |
| `fonts/` | Urbanist + Mulish (variable woff2, lokalnie – bez Google Fonts / RODO-friendly) |
| `img/` | Zdjęcie hero w AVIF/WebP/JPG (640/1024/1920), obraz OG, ikony |
| `.htaccess` | HTTPS + www, przekierowania starych adresów WP, nagłówki bezpieczeństwa, cache |
| `404.html`, `robots.txt`, `sitemap.xml` | Standard SEO |

## Wdrożenie na obecny hosting (FTP / menedżer plików)

Paczka: `dist/maciej-jankowski-ftp.zip`. Wymaga PHP 8.1 lub nowszego.

1. Zrób kopię zapasową WordPressa (pliki + baza).
2. W `formularz-ustawienia.php` wpisz w polu `do` adres, na który mają przychodzić wiadomości.
3. Usuń z katalogu domeny pliki WordPressa (`wp-admin`, `wp-content`, `wp-includes`, `wp-*.php`, `index.php`, `xmlrpc.php`, stary `.htaccess`). Zostaw `.well-known`, jeśli jest.
4. Wgraj zawartość paczki, razem z ukrytym `.htaccess`, i wyczyść cache LiteSpeed.
5. Wyślij testową wiadomość z `/meeting/` i sprawdź skrzynkę (także spam).
6. Sprawdź `/`, `/meet`, `/kalendarz/` i nieistniejący adres (404).

Powrót do poprzedniej wersji: przywróć pliki z kopii. Bazy nie trzeba ruszać, dopóki jej nie usuniesz.

## Wdrożenie na Hostilo.app

Paczka: `dist/maciej-jankowski-hostilo.zip`. Formularz używa wbudowanej obsługi Hostilo. Token działa tylko na stronie, do której należy, więc paczka jest dla strony `maciej-jankowski-demo`. Dla innej strony zmień `TOKEN` i `SITE_URL` w `dist/build.sh`. Podstrony demo mają `noindex`.

## Budowanie paczek

`bash dist/build.sh` z katalogu głównego repozytorium.

## Edycja treści

Tekst biogramu jest w `index.html` w sekcji `<div class="bio">`. Link do LinkedIn występuje w `index.html` i w stopkach podstron.
