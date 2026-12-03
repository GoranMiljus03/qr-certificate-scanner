<?php
/*
 * AIMCS QR — DEMO: lista dosadašnjih skeniranja iz lokalne demo baze (najnovija prva).
 *
 *   GET api/istorija.php            → poslednjih 20
 *   GET api/istorija.php?limit=50   → poslednjih 50 (najviše 100)
 *
 *   200 → { ok: true, ukupno: 37, prikazano: 20, zapisi: [ { id, broj_uverenja, …, datum_skeniranja }, … ] }
 *   503 → { ok: false, greska: "…" }   (baza nije dostupna)
 *
 * NIJE AIMCS: čita samo lokalnu demo bazu aimcs_qr_demo.
 */
declare(strict_types=1);
require __DIR__ . '/config.php';

samoMetoda('GET');

$limit = filter_var($_GET['limit'] ?? 20, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 100]]);
if ($limit === false) {
    $limit = 20;
}

$db = baza();
$upit = $db->prepare(
    'SELECT id, broj_uverenja, izdala, vazi_od, vazi_do, vrsta_zivotinje, id_gazdinstva, kolicina,
            prezime, ime, broj_zivotinje, datum_skeniranja
       FROM skeniranja
      ORDER BY id DESC
      LIMIT :limit'
);
$upit->bindValue(':limit', $limit, PDO::PARAM_INT);
$upit->execute();
$zapisi = $upit->fetchAll();

$ukupno = (int) $db->query('SELECT COUNT(*) FROM skeniranja')->fetchColumn();

odgovori(200, [
    'ok'        => true,
    'ukupno'    => $ukupno,
    'prikazano' => count($zapisi),
    'zapisi'    => $zapisi,
]);
