/*
 * AIMCS QR — PARSER sadržaja QR koda sa elektronskog zdravstvenog uverenja.
 *
 * Primer stvarnog (dešifrovanog) sadržaja:
 *   ELEKTRONSKO UVERENJE, SN101321839; IZDALA=PVS VS-ZOO-LEK D.O.O.;
 *   VAZI OD 02.11.2026 DO 12.11.2026; GOVECE; HID=705632003202;
 *   KOLICINA=1 ZIVOTINJA; ARNAUTOVIC MILAN; ZIVOTINJE ID=7128684283
 *
 * Princip (otpornost na razlike):
 *  - Polja sa ključem (SN, IZDALA=, VAZI OD/DO, HID=, KOLICINA=, ZIVOTINJE ID=) traže se REGEXOM PO
 *    KLJUČNOJ REČI u celom tekstu — redosled delova nije bitan.
 *  - Delovi BEZ ključa (vrsta životinje, vlasnik) prepoznaju se po SADRŽAJU: vrsta iz rečnika vrsta,
 *    vlasnik je deo od 2+ reči koji nije ništa drugo. Ne oslanjamo se na poziciju.
 *  - Tolerantno na: mala/velika slova, dijakritike (Ž/Č/Ć/Š/Đ), višak razmaka, novi red umesto ";",
 *    tačku iza datuma ("2.11.2026."), više brojeva životinja, nepoznate dodatne KLJUČ=VREDNOST delove.
 *
 * Ova datoteka je DELJENA: koristi je ekstenzija, demo stranica i testovi. Ne zavisi od stranice (DOM).
 */
(function (root) {
  'use strict';
  var NS = (root.AIMCS_QR = root.AIMCS_QR || {});
  var U = NS.util;
  if (!U && typeof require === 'function') U = require('./util.js');

  // Rečnik vrsta životinja (normalizovano: bez dijakritika, velika slova). Dopunjivo.
  var VRSTE = [
    'GOVECE', 'GOVEDA', 'GOVEDO', 'TELE', 'TELAD', 'TELICA', 'JUNAD', 'JUNE', 'JUNICA', 'JUNICE',
    'BIK', 'BIKOVI', 'KRAVA', 'KRAVE', 'VOL', 'VOLOVI', 'BIVO', 'BIVOLI',
    'SVINJE', 'SVINJA', 'SVINJCE', 'PRASAD', 'PRASE', 'PRASCI', 'KRMACA', 'KRMACE', 'NAZIMICA', 'NAZIMICE', 'NERAST', 'TOVLJENICI',
    'OVCE', 'OVCA', 'OVAN', 'OVNOVI', 'JAGNJAD', 'JAGNJE', 'JAGNJICI',
    'KOZE', 'KOZA', 'JARAC', 'JARCEVI', 'JARAD', 'JARE',
    'KONJ', 'KONJI', 'KOBILA', 'KOBILE', 'ZDREBAD', 'ZDREBE', 'MAGARAC', 'MAGARCI', 'MAZGA', 'KOPITARI',
    'ZIVINA', 'PILICI', 'PILE', 'BROJLERI', 'KOKOSKE', 'KOKOSI', 'CURKE', 'CURICI', 'PURE', 'CURE', 'PATKE', 'GUSKE', 'NOJEVI',
    'KUNICI', 'ZECEVI', 'DIVLJAC', 'JELENI', 'DIVLJE SVINJE'
  ];

  // Oznake pravnog lica u nazivu vlasnika (tada ne delimo na prezime/ime).
  var PRAVNO_LICE = /(\bD\.?\s?O\.?\s?O\b|\bA\.?\s?D\b\.?|\bZ\.?\s?Z\b|\bZADRUGA\b|\bPREDUZE|\bDRUSTVO\b|\bKOMPANIJA\b|\bFARMA\b|\bD\.?\s?D\b\.?)/;

  var DATUM = '(\\d{1,2})\\s*\\.\\s*(\\d{1,2})\\s*\\.\\s*(\\d{4})\\.?';

  // Regex po ključnim rečima (rade nad celim tekstom; vrednost traje do ";" ili novog reda).
  var R = {
    sn: /\bSN\s*[-:=.]?\s*(\d{5,})/i,
    brojBezSn: /UVERENJ[A-Z]*\s*(?:BR(?:OJ)?\.?)?\s*[,:=]?\s*(\d{6,})/i,
    izdala: /\bIZDA(?:LA|O|TO\s+OD)\s*[=:]\s*([^;\r\n]+)/i,
    vazi: new RegExp('VA[ZŽ]I\\s*OD\\s*' + DATUM + '\\s*DO\\s*' + DATUM, 'i'),
    hid: /\bHID\s*[=:]\s*([0-9]+)/i,
    kolicina: /\bKOLI[CČ]INA\s*[=:]\s*(\d+)\s*([^;\r\n]*)/i,
    // (?<!…) umesto \b: JS-ov \b ne smatra "Ž" slovom, pa \bŽIVOTINJE ne bi pogodilo.
    zivotinjeId: /(?:(?<![A-Za-zČĆŠŽĐčćšžđ])[ZŽ]IVOTINJ[AEI]?\s*ID|\bID\s*[ZŽ]IVOTINJ[AEI]?)\s*[=:]\s*([^;\r\n]+)/i
  };

  function ociscenUlaz(tekst) {
    var t = String(tekst == null ? '' : tekst)
      .replace(/^﻿/, '')
      .replace(/ /g, ' ')
      .trim()
      .replace(/^["'„“]+|["'”“]+$/g, '')
      .trim();
    // CapsLock + USB skener daju ceo tekst malim slovima — QR uverenja je uvek velikim slovima.
    if (/[a-zčćšžđ]/.test(t) && !/[A-ZČĆŠŽĐ]/.test(t)) t = t.toUpperCase();
    return t;
  }

  function jednaLinija(s) {
    return String(s).replace(/\s+/g, ' ').trim();
  }

  /** Da li deo teksta pripada nekom ključnom polju (pa NIJE kandidat za vrstu/vlasnika). */
  function jeKljucniDeo(deo) {
    var k = U.zaPoredjenje(deo);
    return (
      /=/.test(deo) ||
      /UVERENJ/.test(k) ||
      /\bSN\s*[-:=.]?\s*\d{5,}/.test(k) ||
      /\bVAZI\s*OD\b/.test(k) ||
      /^(IZDALA|HID|KOLICINA)\b/.test(k)
    );
  }

  function jeVrsta(deo) {
    var k = U.zaPoredjenje(deo);
    if (VRSTE.indexOf(k) !== -1) return true;
    var prvaRec = k.split(' ')[0];
    return VRSTE.indexOf(prvaRec) !== -1 && k.split(' ').length <= 3;
  }

  /** "ARNAUTOVIC MILAN" → { prezime, ime }. Konvencija na uverenju: PREZIME IME. */
  function podeliImePrezime(vlasnik, upozorenja) {
    var reci = jednaLinija(vlasnik).split(' ').filter(Boolean);
    if (PRAVNO_LICE.test(U.zaPoredjenje(vlasnik))) {
      upozorenja.push('Vlasnik izgleda kao pravno lice ("' + vlasnik + '") — ceo naziv je upisan u polje Prezime, Ime je prazno.');
      return { prezime: jednaLinija(vlasnik), ime: '', pravnoLice: true };
    }
    if (reci.length === 1) {
      upozorenja.push('Vlasnik ima samo jednu reč ("' + vlasnik + '") — upisano kao prezime, ime proveriti ručno.');
      return { prezime: reci[0], ime: '', pravnoLice: false };
    }
    if (reci.length > 2) {
      upozorenja.push('Ime vlasnika ima ' + reci.length + ' reči ("' + vlasnik + '") — pretpostavljeno: poslednja reč je ime, ostalo prezime. Proveriti.');
    }
    return { prezime: reci.slice(0, -1).join(' '), ime: reci[reci.length - 1], pravnoLice: false };
  }

  /**
   * Glavna funkcija.
   * @param {string} tekst — sirov tekst pročitan sa QR koda (kamera, USB skener ili nalepljen).
   * @returns {{ok:boolean, jeUverenje:boolean, podaci:object, upozorenja:string[], greske:string[], ulaz:string}}
   */
  function parsirajUverenje(tekst) {
    var ulaz = ociscenUlaz(tekst);
    var upozorenja = [];
    var greske = [];
    var p = {
      brojUverenja: '',
      oznakaUverenja: '',
      izdala: '',
      vaziOd: '',
      vaziDo: '',
      vaziOdISO: '',
      vaziDoISO: '',
      vrstaZivotinje: '',
      idGazdinstva: '',
      kolicina: null,
      jedinicaKolicine: '',
      vlasnik: '',
      prezime: '',
      ime: '',
      pravnoLice: false,
      brojZivotinje: '',
      brojeviZivotinja: [],
      ostalo: {}
    };

    if (!ulaz) {
      return { ok: false, jeUverenje: false, podaci: p, upozorenja: upozorenja, greske: ['Prazan tekst.'], ulaz: ulaz };
    }

    var m;

    // 1) Broj uverenja: "SN101321839" (ili, rezervno, "UVERENJE BR. 101321839")
    if ((m = R.sn.exec(ulaz))) {
      p.brojUverenja = m[1];
      p.oznakaUverenja = 'SN' + m[1];
    } else if ((m = R.brojBezSn.exec(ulaz))) {
      p.brojUverenja = m[1];
      p.oznakaUverenja = m[1];
      upozorenja.push('Broj uverenja nije u obliku "SN…" — uzet broj iza reči UVERENJE.');
    }

    // 2) Izdala
    if ((m = R.izdala.exec(ulaz))) p.izdala = jednaLinija(m[1]);

    // 3) Važenje
    if ((m = R.vazi.exec(ulaz))) {
      var od = U.parsirajDatum(m[1], m[2], m[3]);
      var dok = U.parsirajDatum(m[4], m[5], m[6]);
      if (od) { p.vaziOd = od.tekst; p.vaziOdISO = od.iso; } else upozorenja.push('Neispravan datum "važi od".');
      if (dok) { p.vaziDo = dok.tekst; p.vaziDoISO = dok.iso; } else upozorenja.push('Neispravan datum "važi do".');
      if (od && dok && od.datum > dok.datum) upozorenja.push('Datum "važi od" je posle datuma "važi do".');
    }

    // 4) HID — ID broj gazdinstva
    if ((m = R.hid.exec(ulaz))) p.idGazdinstva = m[1];

    // 5) Količina
    if ((m = R.kolicina.exec(ulaz))) {
      p.kolicina = parseInt(m[1], 10);
      p.jedinicaKolicine = jednaLinija(m[2]);
    }

    // 6) Broj(evi) životinje
    if ((m = R.zivotinjeId.exec(ulaz))) {
      p.brojeviZivotinja = m[1].split(/[\s,]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      p.brojZivotinje = p.brojeviZivotinja[0] || '';
    }

    // 7) Delovi bez ključa + nepoznati KLJUČ=VREDNOST (čuvamo za buduće forme)
    var delovi = ulaz.split(/[;\r\n]+/).map(jednaLinija).filter(Boolean);
    var bezKljuca = [];
    var POZNATI = /^(IZDALA|IZDAO|IZDATO OD|HID|KOLICINA|(ZIVOTINJ[AEI]? ID)|(ID ZIVOTINJ[AEI]?))$/;
    delovi.forEach(function (deo) {
      var kv = /^([^=]{1,40}?)\s*=\s*(.*)$/.exec(deo);
      if (kv) {
        var kljuc = U.zaPoredjenje(kv[1]);
        if (!POZNATI.test(kljuc)) p.ostalo[kljuc] = jednaLinija(kv[2]);
        return;
      }
      if (!jeKljucniDeo(deo)) bezKljuca.push(deo);
    });

    // vrsta: prvi deo bez ključa koji je u rečniku vrsta
    var vrstaIdx = -1;
    for (var i = 0; i < bezKljuca.length; i++) {
      if (jeVrsta(bezKljuca[i])) { vrstaIdx = i; break; }
    }
    var ostali = bezKljuca.slice();
    if (vrstaIdx !== -1) {
      p.vrstaZivotinje = bezKljuca[vrstaIdx];
      ostali.splice(vrstaIdx, 1);
    }

    // vlasnik: prvi preostali deo sa 2+ reči (ili pravno lice); rezervno: jedna reč
    var vlasnikIdx = -1;
    for (var j = 0; j < ostali.length; j++) {
      if (ostali[j].split(' ').length >= 2) { vlasnikIdx = j; break; }
    }
    if (vlasnikIdx === -1 && ostali.length > 0) {
      // Nema dvočlanog dela. Ako vrsta još nije nađena, a imamo 2 jednočlana dela,
      // prvi tretiramo kao vrstu (nepoznatu rečniku), drugi kao vlasnika.
      if (!p.vrstaZivotinje && ostali.length >= 2) {
        p.vrstaZivotinje = ostali.shift();
        upozorenja.push('Vrsta životinje "' + p.vrstaZivotinje + '" nije u rečniku vrsta — proveriti.');
      }
      vlasnikIdx = 0;
    }
    if (vlasnikIdx !== -1) {
      p.vlasnik = ostali[vlasnikIdx];
      ostali.splice(vlasnikIdx, 1);
      var ip = podeliImePrezime(p.vlasnik, upozorenja);
      p.prezime = ip.prezime;
      p.ime = ip.ime;
      p.pravnoLice = ip.pravnoLice;
    }
    if (!p.vrstaZivotinje && ostali.length === 1 && ostali[0].split(' ').length === 1) {
      p.vrstaZivotinje = ostali.shift();
      upozorenja.push('Vrsta životinje "' + p.vrstaZivotinje + '" nije u rečniku vrsta — proveriti.');
    }
    if (ostali.length) p.ostalo.NEPREPOZNATO = ostali.join('; ');

    // 8) Provera obaveznih / očekivanih podataka
    var jeUverenje = /UVERENJ/i.test(U.bezDijakritika(ulaz)) || !!p.oznakaUverenja;
    if (!p.brojUverenja) greske.push('Nije pronađen broj uverenja (SN…).');
    if (!p.idGazdinstva) greske.push('Nije pronađen ID broj gazdinstva (HID=…).');
    if (!p.brojZivotinje) upozorenja.push('Nije pronađen broj životinje (ZIVOTINJE ID=…).');
    if (!p.vlasnik) upozorenja.push('Nije pronađen vlasnik (prezime i ime).');
    if (!p.vrstaZivotinje) upozorenja.push('Nije pronađena vrsta životinje.');
    if (!p.vaziDo) upozorenja.push('Nije pronađen period važenja (VAZI OD … DO …).');
    if (!p.izdala) upozorenja.push('Nije pronađeno ko je izdao uverenje (IZDALA=…).');
    if (p.kolicina !== null && p.kolicina > 1) {
      var n10 = p.kolicina % 10, n100 = p.kolicina % 100;
      var rec = n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14) ? 'životinje' : 'životinja';
      upozorenja.push('Uverenje glasi na ' + p.kolicina + ' ' + rec + ' — upisan je prvi broj životinje (' + p.brojZivotinje + '). Ostale unesite posebno.');
    }
    if (p.kolicina !== null && p.brojeviZivotinja.length > 0 && p.brojeviZivotinja.length !== p.kolicina) {
      upozorenja.push('Količina (' + p.kolicina + ') se ne slaže sa brojem navedenih ID-jeva životinja (' + p.brojeviZivotinja.length + ').');
    }

    return {
      ok: greske.length === 0,
      jeUverenje: jeUverenje,
      podaci: p,
      upozorenja: upozorenja,
      greske: greske,
      ulaz: ulaz
    };
  }

  /**
   * Provera važenja uverenja na dati dan (podrazumevano danas). Granice su UKLJUČENE.
   * @returns {{status:'vazi'|'isteklo'|'nije-pocelo'|'nepoznato', preostaloDana:number|null, poruka:string}}
   */
  function proveriVazenje(podaci, danas) {
    danas = danas || new Date();
    var d0 = new Date(danas.getFullYear(), danas.getMonth(), danas.getDate());
    if (!podaci || !podaci.vaziOdISO || !podaci.vaziDoISO) {
      return { status: 'nepoznato', preostaloDana: null, poruka: 'Period važenja nije poznat — proveriti ručno.' };
    }
    var od = new Date(podaci.vaziOdISO + 'T00:00:00');
    var dok = new Date(podaci.vaziDoISO + 'T00:00:00');
    var DAN = 24 * 3600 * 1000;
    if (d0 < od) {
      return { status: 'nije-pocelo', preostaloDana: null, poruka: 'Uverenje još ne važi (važi od ' + podaci.vaziOd + ').' };
    }
    if (d0 > dok) {
      var kasni = Math.round((d0 - dok) / DAN);
      return { status: 'isteklo', preostaloDana: -kasni, poruka: 'UVERENJE JE ISTEKLO ' + podaci.vaziDo + ' (pre ' + kasni + ' dana).' };
    }
    var ostalo = Math.round((dok - d0) / DAN);
    return {
      status: 'vazi',
      preostaloDana: ostalo,
      poruka: 'Uverenje važi do ' + podaci.vaziDo + (ostalo === 0 ? ' (danas je poslednji dan).' : ' (još ' + ostalo + ' dana).')
    };
  }

  NS.parser = {
    parsirajUverenje: parsirajUverenje,
    proveriVazenje: proveriVazenje,
    VRSTE: VRSTE
  };

  if (typeof module === 'object' && module.exports) module.exports = NS.parser;
})(typeof globalThis !== 'undefined' ? globalThis : this);
