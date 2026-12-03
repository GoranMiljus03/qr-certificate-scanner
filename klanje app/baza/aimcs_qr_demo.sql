-- =====================================================================================
--  AIMCS QR — DEMO BAZA (istorija TEST-skeniranja za prezentaciju)
--
--  OVO NIJE AIMCS BAZA. Prava AIMCS baza je na serverima Uprave za veterinu i ovaj
--  projekat joj nema pristup. Ova lokalna baza samo pamti naša test-skeniranja da bi
--  demo izgledao kao pravi sistem.
--
--  Uvoz: phpMyAdmin → kartica "Import" (Uvoz) → izaberite ovaj fajl → "Go" (Izvrši).
--  Fajl sam pravi bazu "aimcs_qr_demo" i tabelu "skeniranja". Bezbedno ga je
--  pokrenuti više puta: postojeći podaci se NE brišu.
--  (Za pražnjenje istorije pred prezentaciju: phpMyAdmin → tabela → "Empty" / TRUNCATE.)
-- =====================================================================================

CREATE DATABASE IF NOT EXISTS `aimcs_qr_demo`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `aimcs_qr_demo`;

CREATE TABLE IF NOT EXISTS `skeniranja` (
  `id`               INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  `broj_uverenja`    VARCHAR(20)       NOT NULL                 COMMENT 'npr. 101321839 (iz SN101321839)',
  `izdala`           VARCHAR(150)      NULL                     COMMENT 'veterinarska stanica, npr. PVS VS-ZOO-LEK D.O.O.',
  `vazi_od`          DATE              NULL,
  `vazi_do`          DATE              NULL,
  `vrsta_zivotinje`  VARCHAR(50)       NULL                     COMMENT 'npr. GOVECE, SVINJE',
  `id_gazdinstva`    VARCHAR(20)       NOT NULL                 COMMENT 'HID — tekst, da se ne izgube vodeće nule',
  `kolicina`         SMALLINT UNSIGNED NULL                     COMMENT 'broj životinja na uverenju',
  `prezime`          VARCHAR(100)      NULL,
  `ime`              VARCHAR(100)      NULL,
  `broj_zivotinje`   VARCHAR(30)       NULL                     COMMENT 'ID životinje (ušna markica)',
  `datum_skeniranja` TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'kada je zapis snimljen (popunjava baza)',
  PRIMARY KEY (`id`),
  KEY `idx_datum_skeniranja` (`datum_skeniranja`),
  KEY `idx_broj_uverenja` (`broj_uverenja`),
  KEY `idx_id_gazdinstva` (`id_gazdinstva`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='DEMO: istorija test-skeniranja QR uverenja (NIJE AIMCS baza)';

-- (Opciono) jedan primer-zapis, da tabela u demou ne bude prazna pri prvom otvaranju.
-- Ubacuje se samo ako je tabela prazna.
INSERT INTO `skeniranja`
  (`broj_uverenja`, `izdala`, `vazi_od`, `vazi_do`, `vrsta_zivotinje`, `id_gazdinstva`,
   `kolicina`, `prezime`, `ime`, `broj_zivotinje`)
SELECT '101321839', 'PVS VS-ZOO-LEK D.O.O.', '2026-11-02', '2026-11-12', 'GOVECE', '705632003202',
       1, 'ARNAUTOVIC', 'MILAN', '7128684283'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `skeniranja`);
