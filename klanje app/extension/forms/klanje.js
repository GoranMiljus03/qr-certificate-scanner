/*
 * AIMCS QR — OPIS FORME: KLANJE ŽIVOTINJA
 *
 * Ovo je jedini fajl koji je specifičan za formu klanja. Parser, kamera, USB skener i popunjavanje
 * su zajednički (extension/core/). Za novu AIMCS formu: kopirati forms/_sablon.js (vidi README).
 */
(function (root) {
  'use strict';
  var NS = root.AIMCS_QR;

  // ###########################################################################################
  // ##                                                                                       ##
  // ##   MESTO ZA DOPUNU — PRAVI SELEKTORI POLJA SA AIMCS STRANICE ZA KLANJE                 ##
  // ##                                                                                       ##
  // ##   Trenutno su svi selektori null → polje se traži po TEKSTU LABELE (radi na demo      ##
  // ##   stranici, a verovatno i na pravoj, ali to treba potvrditi).                         ##
  // ##                                                                                       ##
  // ##   Kako dobiti prave vrednosti: veterinar na pravoj stranici klikne                    ##
  // ##   "Skeniraj QR kod" → "Snimak polja (za podešavanje)" → "Kopiraj" i pošalje tekst.    ##
  // ##   U tom tekstu je gotov FIELD_MAP blok sa selektorima — samo ga nalepiti ovde.        ##
  // ##                                                                                       ##
  // ##   Selektor je CSS selektor:  '#P_BROJ_UVERENJA'   ili   '[name="p_broj_uverenja"]'    ##
  // ##   Kad je selektor upisan, ima prednost nad labelom (labela ostaje kao rezerva).       ##
  // ##                                                                                       ##
  // ###########################################################################################
  var FIELD_MAP = {
    //  ključ iz parsera   labela na formi (tekst pored polja)                selektor (DOPUNA)
    brojUverenja:  { labela: 'Broj zdravstvenog uverenja', selektor: null /* DOPUNA, npr. '#P_BR_UVERENJA' */ },
    brojZivotinje: { labela: 'Broj životinje',             selektor: null /* DOPUNA */ },
    idGazdinstva:  { labela: 'ID broj gazdinstva',         selektor: null /* DOPUNA */ },
    prezime:       { labela: 'Prezime',                    selektor: null /* DOPUNA */ },
    ime:           { labela: 'Ime',                        selektor: null /* DOPUNA */ },
    izdala:        { labela: 'Izdato od VS',               selektor: null /* DOPUNA */ }

    // Ako AIMCS očekuje broj uverenja SA prefiksom "SN", zameniti prvi red sa:
    //   brojUverenja: { labela: 'Broj zdravstvenog uverenja', selektor: null, izvor: 'oznakaUverenja' },
    //
    // Primer polja koje NIJE iz QR koda, a moglo bi da se popuni automatski (isključeno dok se ne dogovori):
    //   datumDolaska: { labela: 'Datum dolaska', selektor: null,
    //                   vrednost: function () { return NS.util.formatDatum(new Date()); } },
  };
  // ###########################################################################################

  // Polja forme koja QR kod NE sadrži — unose se ručno. Ovde su navedena da bi ih "Snimak polja"
  // (dijagnostika) takođe pronašao i zabeležio njihove ID-jeve (za buduće proširenje, npr. fiksni
  // ID klanice po korisniku ili današnji datum).
  var RUCNA_POLJA = {
    ulica:          { labela: 'Ulica/kućni broj' },
    postaMesto:     { labela: 'Poštanski broj/Mesto' },
    idKlanice:      { labela: 'ID broj klanice' },
    nazivKlanice:   { labela: 'Naziv klanice' },
    datumDolaska:   { labela: 'Datum dolaska' },
    datumKlanja:    { labela: 'Datum klanja' },
    vrstaKlanja:    { labela: ['Redovno/Prinudno klanje', 'Redovno/Prinudno', 'Vrsta klanja'] }
  };

  NS.forme.registruj({
    id: 'klanje',
    naziv: 'Klanje životinja',
    prepoznavanje: {
      // DOPUNA (opciono): deo adrese stranice forme za klanje, npr. 'klanje' ili 'p_form=KL01'.
      // Dok je prazno, forma se prepoznaje po tekstu na stranici (svi navedeni tekstovi moraju postojati).
      urlSadrzi: [],
      tekstSadrzi: ['Datum klanja', 'ID broj klanice']
    },
    FIELD_MAP: FIELD_MAP,
    RUCNA_POLJA: RUCNA_POLJA,
    // Događaji koji se okidaju posle upisa (da bi reagovali onchange handleri stare stranice).
    // Ako stranica radi proveru na izlasku iz polja, dodati 'blur'.
    dogadjaji: ['input', 'change']
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
