/*
 * AIMCS QR — ŠABLON ZA NOVU AIMCS FORMU  (ovaj fajl se NE učitava; služi za kopiranje)
 *
 * Postupak (detaljno u README, odeljak "Proširenje na ostale forme"):
 *   1. Kopirati ovaj fajl u forms/<naziv>.js (npr. forms/premestanje.js).
 *   2. Popuniti id, naziv, prepoznavanje i FIELD_MAP (ključevi su polja iz parsera, vidi dole).
 *   3. Dodati "forms/<naziv>.js" u manifest.json → content_scripts → js, ODMAH POSLE forms/klanje.js
 *      (a pre content.js).
 *   4. chrome://extensions → Reload ekstenzije.
 *
 * Dostupni ključevi iz parsera (AIMCS_QR.parser.parsirajUverenje(...).podaci):
 *   brojUverenja ("101321839"), oznakaUverenja ("SN101321839"), izdala, vaziOd, vaziDo ("12.11.2026"),
 *   vaziOdISO, vaziDoISO ("2026-11-12"), vrstaZivotinje, idGazdinstva, kolicina (broj), jedinicaKolicine,
 *   vlasnik ("ARNAUTOVIC MILAN"), prezime, ime, pravnoLice, brojZivotinje, brojeviZivotinja (niz), ostalo (objekat)
 */
(function (root) {
  'use strict';
  var NS = root.AIMCS_QR;

  // ######################## MESTO ZA DOPUNU — FIELD_MAP ZA OVU FORMU ########################
  var FIELD_MAP = {
    brojUverenja:  { labela: 'Broj zdravstvenog uverenja', selektor: null },
    idGazdinstva:  { labela: 'ID broj gazdinstva',         selektor: null },
    brojZivotinje: { labela: 'Broj životinje',             selektor: null }
    // vrstaZivotinje: { labela: 'Vrsta životinje', selektor: null },          // radi i za <select>
    // kolicina:       { labela: 'Broj grla', selektor: null },
    // vlasnik:        { labela: 'Vlasnik', selektor: null },                  // ceo naziv u jedno polje
    // sviBrojevi:     { labela: 'Brojevi životinja', selektor: null,
    //                   vrednost: function (p) { return p.brojeviZivotinja.join(', '); } }
  };
  // ##########################################################################################

  NS.forme.registruj({
    id: 'nova-forma',                       // kratak jedinstveni ID
    naziv: 'Naziv forme u AIMCS-u',
    prepoznavanje: {
      urlSadrzi: [],                        // deo adrese stranice (najpouzdanije, iz "Snimka polja")
      tekstSadrzi: ['Tekst koji postoji SAMO na ovoj formi', 'Još jedan takav tekst']
    },
    FIELD_MAP: FIELD_MAP,
    RUCNA_POLJA: {},
    dogadjaji: ['input', 'change']
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
