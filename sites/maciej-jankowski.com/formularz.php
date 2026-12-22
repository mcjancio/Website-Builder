<?php
// Odbiera formularz ze strony /meeting/ i wysyła go e-mailem. Ustawienia: formularz-ustawienia.php
declare(strict_types=1);

$json = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function odpowiedz(int $kod, string $status, string $tekst): never
{
    global $json;
    if (!$json && $status === 'success') {
        header('Location: /meeting/#wyslano', true, 303);
        exit;
    }
    http_response_code($kod);
    header('X-Robots-Tag: noindex');
    header('Content-Type: ' . ($json ? 'application/json' : 'text/plain') . '; charset=UTF-8');
    echo $json ? json_encode(['status' => $status, 'message' => $tekst], JSON_UNESCAPED_UNICODE) : $tekst;
    exit;
}

function pole(string $nazwa, int $max, bool $wieleLinii = false): string
{
    $v = $_POST[$nazwa] ?? '';
    if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) {
        return '';
    }
    // Bez znaków sterujących: w polach jednoliniowych znikają też końce linii
    $v = preg_replace($wieleLinii ? '/[^\P{C}\n\t]/u' : '/\p{C}+/u', $wieleLinii ? '' : ' ', $v);
    return mb_substr(trim($v), 0, $max);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    odpowiedz(405, 'error', 'Formularz przyjmuje tylko wysłane wiadomości.');
}

if (pole('_honey', 100) !== '') {
    odpowiedz(200, 'success', 'OK'); // bot
}

$imie = pole('name', 100);
$email = pole('email', 150);
$telefon = pole('telefon', 30);
$dzien = pole('proponowany_dzien', 10);
$pora = pole('pora', 30);
$wiadomosc = pole('message', 3000, true);

if ($imie === '' || $wiadomosc === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $dzien)) {
    odpowiedz(400, 'error', 'Uzupełnij imię, poprawny e-mail, dzień i wiadomość.');
}

$ustawienia = require __DIR__ . '/formularz-ustawienia.php';
if (!filter_var($ustawienia['do'], FILTER_VALIDATE_EMAIL)) {
    error_log('formularz.php: brak adresu odbiorcy w formularz-ustawienia.php');
    odpowiedz(503, 'error', 'Formularz jest chwilowo niedostępny.');
}

$tresc = "Imię i nazwisko: $imie\nE-mail: $email\nTelefon: " . ($telefon ?: '-')
    . "\nProponowany dzień: $dzien\nPora: $pora\n\n$wiadomosc\n";

$wyslano = mail(
    $ustawienia['do'],
    mb_encode_mimeheader("Propozycja spotkania: $imie", 'UTF-8', 'B'),
    chunk_split(base64_encode($tresc)),
    [
        'From' => $ustawienia['od'],
        'Reply-To' => $email,
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'base64',
    ]
);

$wyslano
    ? odpowiedz(200, 'success', 'Wiadomość wysłana.')
    : odpowiedz(500, 'error', 'Nie udało się wysłać wiadomości.');
