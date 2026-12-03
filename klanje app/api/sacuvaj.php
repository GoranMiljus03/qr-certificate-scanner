<?php
/*
 * AIMCS QR — DEMO: upis jednog skeniranja u lokalnu demo bazu.
 *
 *   POST api/sacuvaj.php
 *   Content-Type: application/json
 *   {
 *     "brojUverenja": "101321839",  "izdala": "PVS VS-ZOO-LEK D.O.O.",
 *     "vaziOd": "02.11.2026",       "vaziDo": "12.11.2026",
 *     "vrstaZivotinje": "GOVECE",   "idGazdinstva": "705632003202",
 *     "kolicina": 1,                "prezime": "ARNAUTOVIC",  "ime": "MILAN",
 *     "brojZivotinje": "7128684283"
 *   }
 *   Ključevi su isti kao u JS parseru (AIMCS_QR.parser). Obavezni: brojUverenja, idGazdinstva.
 *
 *   201 → { ok: true, id: 12, prethodnoSnimljeno: 0, zapis: { …red iz baze… } }
 *   400 → { ok: false, greska: "…" }      (neispravni podaci)
 *   503 → { ok: false, greska: "…" }      (baza nije dostupna)
 *
 * NIJE AIMCS: upisuje samo u lokalnu demo bazu aimcs_qr_demo.
 */
declare(strict_types=1);
require __DIR__ . '/config.php';

samoMetoda('POST');

// --- čitanje ulaza (JSON; rezervno i obična HTML forma)
$sirovo = file_get_contents('php://input', false, null, 0, 20000) ?: '';
$ulaz = json_decode($sirovo, true);
if (!is_array($ulaz)) {
    if (trim($sirovo) !== '' && $_POST === []) {
        odgovori(400, ['ok' => false, 'greska' => 'Neispravan JSON: ' . json_last_error_msg() . ' (tekst mora biti u UTF-8).']);
    }
    $ulaz = $_POST;
}
if (!$ulaz) {
    odgovori(400, ['ok' => false, 'greska' => 'Nisu poslati podaci (očekuje se JSON).']);
}

// --- provera i normalizacija
try {
    $z = [
        'broj_uverenja'   => tekst($ulaz['brojUverenja'] ?? null, 20),
        'izdala'          => tekst($ulaz['izdala'] ?? null, 150),
        'vazi_od'         => datum($ulaz['vaziOd'] ?? null, 'važi od'),
        'vazi_do'         => datum($ulaz['vaziDo'] ?? null, 'važi do'),
        'vrsta_zivotinje' => tekst($ulaz['vrstaZivotinje'] ?? null, 50),
        'id_gazdinstva'   => tekst($ulaz['idGazdinstva'] ?? null, 20),
        'kolicina'        => null,
        'prezime'         => tekst($ulaz['prezime'] ?? null, 100),
        'ime'             => tekst($ulaz['ime'] ?? null, 100),
        'broj_zivotinje'  => tekst($ulaz['brojZivotinje'] ?? null, 30),
    ];
} catch (InvalidArgumentException $e) {
    odgovori(400, ['ok' => false, 'greska' => $e->getMessage()]);
}

$greske = [];
if ($z['broj_uverenja'] === null) {
    $greske[] = 'Broj zdravstvenog uverenja je obavezan.';
} elseif (!preg_match('/^[A-Za-z0-9-]+$/', $z['broj_uverenja'])) {
    $greske[] = 'Broj uverenja sme da sadrži samo slova, cifre i crticu.';
}
if ($z['id_gazdinstva'] === null) {
    $greske[] = 'ID broj gazdinstva (HID) je obavezan.';
} elseif (!ctype_digit($z['id_gazdinstva'])) {
    $greske[] = 'ID broj gazdinstva (HID) sme da sadrži samo cifre.';
}
$kol = $ulaz['kolicina'] ?? null;
if ($kol !== null && $kol !== '') {
    if (!is_numeric($kol) || (int) $kol != $kol || (int) $kol < 0 || (int) $kol > 65535) {
        $greske[] = 'Količina mora biti ceo broj od 0 do 65535.';
    } else {
        $z['kolicina'] = (int) $kol;
    }
}
if ($z['vazi_od'] !== null && $z['vazi_do'] !== null && $z['vazi_od'] > $z['vazi_do']) {
    $greske[] = 'Datum "važi od" je posle datuma "važi do".';
}
if ($greske) {
    odgovori(400, ['ok' => false, 'greska' => implode(' ', $greske)]);
}

// --- upis
$db = baza();
$kolone = array_keys($z);
$upit = $db->prepare(
    'INSERT INTO skeniranja (' . implode(', ', $kolone) . ') VALUES (:' . implode(', :', $kolone) . ')'
);
$upit->execute($z);
$id = (int) $db->lastInsertId();

// Da li je isto uverenje (i ista životinja) već snimano ranije? — kao upozorenje u pravom sistemu.
$pre = $db->prepare(
    'SELECT COUNT(*) FROM skeniranja WHERE broj_uverenja = :b AND broj_zivotinje <=> :z AND id <> :id'
);
$pre->execute(['b' => $z['broj_uverenja'], 'z' => $z['broj_zivotinje'], 'id' => $id]);
$prethodno = (int) $pre->fetchColumn();

$red = $db->prepare('SELECT * FROM skeniranja WHERE id = :id');
$red->execute(['id' => $id]);

odgovori(201, [
    'ok'                 => true,
    'id'                 => $id,
    'prethodnoSnimljeno' => $prethodno,
    'zapis'              => $red->fetch(),
]);
