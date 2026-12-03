<?php
/*
 * AIMCS QR — DEMO backend: podešavanja i zajedničke funkcije.
 *
 * OVO NIJE VEZA SA AIMCS-om. Ovaj backend upisuje samo u LOKALNU demo bazu "aimcs_qr_demo"
 * (istorija naših test-skeniranja za prezentaciju). Prava AIMCS baza nam nije dostupna.
 *
 * Namenjeno SAMO za lokalni XAMPP/WAMP (localhost). Ne postavljati na javni server.
 */
declare(strict_types=1);

// ================================== PODEŠAVANJA BAZE ==================================
// XAMPP podrazumevano: korisnik "root", BEZ lozinke, port 3306 — tada ništa ne treba menjati.
$PODESAVANJA = [
    'server'   => '127.0.0.1',
    'port'     => 3306,
    'baza'     => 'aimcs_qr_demo',
    'korisnik' => 'root',
    'lozinka'  => '',          // ← ako root u MySQL-u ima lozinku, upišite je između navodnika
];
// =======================================================================================

// (Za automatske testove: vrednosti se mogu zameniti promenljivama okruženja AIMCS_DB_*.)
define('DB_HOST', getenv('AIMCS_DB_HOST') ?: $PODESAVANJA['server']);
define('DB_PORT', (int) (getenv('AIMCS_DB_PORT') ?: $PODESAVANJA['port']));
define('DB_NAME', getenv('AIMCS_DB_NAME') ?: $PODESAVANJA['baza']);
define('DB_USER', getenv('AIMCS_DB_USER') ?: $PODESAVANJA['korisnik']);
define('DB_PASS', getenv('AIMCS_DB_PASS') !== false ? (string) getenv('AIMCS_DB_PASS') : $PODESAVANJA['lozinka']);

// Ovaj fajl se ne poziva direktno.
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(404);
    exit;
}

// ------------------------------------------------------------------ ODGOVOR (JSON)
/** Šalje JSON odgovor i završava izvršavanje. */
function odgovori(int $status, array $podaci): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($podaci, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Dozvoljava pozive sa lokalnih adresa (npr. demo otvoren preko POKRENI-DEMO.bat na localhost:8765,
 * a PHP na localhost:80). Sa drugih sajtova poziv nije dozvoljen.
 */
function cors(array $metode): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
        header('Access-Control-Allow-Methods: ' . implode(', ', array_merge($metode, ['OPTIONS'])));
        header('Access-Control-Allow-Headers: Content-Type');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

/** Dozvoljena HTTP metoda, inače 405. */
function samoMetoda(string $metoda): void
{
    cors([$metoda]);
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $metoda) {
        header('Allow: ' . $metoda);
        odgovori(405, ['ok' => false, 'greska' => 'Dozvoljena metoda je samo ' . $metoda . '.']);
    }
}

// ------------------------------------------------------------------ BAZA
/** Konekcija na demo bazu. Greške pretvara u razumljive poruke (JSON 503). */
function baza(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    try {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]
        );
        return $pdo;
    } catch (PDOException $e) {
        $kod = (int) ($e->errorInfo[1] ?? $e->getCode());
        if ($kod === 1049) {
            $poruka = 'Baza "' . DB_NAME . '" ne postoji. Uvezite baza/aimcs_qr_demo.sql preko phpMyAdmin-a (Import).';
        } elseif ($kod === 1045) {
            $poruka = 'Pogrešno korisničko ime ili lozinka za bazu. Proverite DB_USER / DB_PASS u api/config.php.';
        } else {
            $poruka = 'Baza nije dostupna. Da li je MySQL pokrenut u XAMPP Control Panel-u?';
        }
        odgovori(503, ['ok' => false, 'greska' => $poruka, 'detalj' => $e->getMessage()]);
    }
}

/** Hvatanje neočekivanih grešaka (npr. tabela ne postoji) → JSON umesto HTML greške. */
set_exception_handler(function (Throwable $e): void {
    $poruka = 'Greška na serveru.';
    if ($e instanceof PDOException && (int) ($e->errorInfo[1] ?? 0) === 1146) {
        $poruka = 'Tabela "skeniranja" ne postoji. Uvezite baza/aimcs_qr_demo.sql preko phpMyAdmin-a.';
    }
    odgovori(500, ['ok' => false, 'greska' => $poruka, 'detalj' => $e->getMessage()]);
});

// ------------------------------------------------------------------ PROVERA ULAZA
/** Tekst: skraćuje razmake, ograničava dužinu; prazno → null. */
function tekst($v, int $max): ?string
{
    if ($v === null || is_array($v) || is_object($v)) {
        return null;
    }
    $t = trim(preg_replace('/\s+/u', ' ', (string) $v) ?? '');
    if ($t === '') {
        return null;
    }
    return mb_substr($t, 0, $max, 'UTF-8');
}

/**
 * Datum: prihvata "02.11.2026", "2.11.2026." ili "2026-11-02" → "2026-11-02".
 * Prazno → null. Neispravan datum → izuzetak InvalidArgumentException.
 */
function datum($v, string $naziv): ?string
{
    $t = tekst($v, 20);
    if ($t === null) {
        return null;
    }
    if (preg_match('/^(\d{1,2})\.(\d{1,2})\.(\d{4})\.?$/', $t, $m)) {
        [$d, $mes, $g] = [(int) $m[1], (int) $m[2], (int) $m[3]];
    } elseif (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $t, $m)) {
        [$g, $mes, $d] = [(int) $m[1], (int) $m[2], (int) $m[3]];
    } else {
        throw new InvalidArgumentException('Neispravan format datuma za "' . $naziv . '": ' . $t);
    }
    if (!checkdate($mes, $d, $g)) {
        throw new InvalidArgumentException('Nepostojeći datum za "' . $naziv . '": ' . $t);
    }
    return sprintf('%04d-%02d-%02d', $g, $mes, $d);
}
