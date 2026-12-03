/*
 * AIMCS QR — POPUNJAVANJE FORME i REGISTAR FORMI.
 *
 * Generički deo: ne zna ništa o konkretnoj formi. Konkretne forme (klanje, …) se opisuju u
 * extension/forms/*.js i registruju preko AIMCS_QR.forme.registruj({...}).
 *
 * Pronalaženje polja, redom:
 *   1. selektor iz FIELD_MAP-a (npr. '#P_BR_UVER') — kad se upišu pravi ID-jevi, ovo ima prednost;
 *   2. tekst labele ("Broj zdravstvenog uverenja") — <label for>, aria-label/placeholder/title,
 *      ili ćelija tabele / tekst ispred polja (tipično za stare PL/SQL stranice).
 */
(function (root) {
  'use strict';
  var NS = (root.AIMCS_QR = root.AIMCS_QR || {});
  var U = NS.util;

  var KONTROLE = 'input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]):not([type=image]), select, textarea';
  var TEKST_ELEMENTI = 'label, td, th, span, div, b, strong, font, p, legend, dt, dd, li, i, em, nobr';
  var UI_ATRIBUT = 'data-aimcs-qr-ui'; // naši sopstveni elementi — preskaču se

  // ------------------------------------------------------------------ REGISTAR FORMI
  var registar = [];

  var forme = {
    /** Registruje opis forme (poziva se iz extension/forms/*.js). */
    registruj: function (def) {
      if (!def || !def.id || !def.FIELD_MAP) throw new Error('Opis forme mora imati id i FIELD_MAP');
      forme.ukloni(def.id);
      registar.push(def);
      return def;
    },
    ukloni: function (id) {
      registar = registar.filter(function (f) { return f.id !== id; });
    },
    sve: function () {
      return registar.slice();
    },
    poId: function (id) {
      return registar.filter(function (f) { return f.id === id; })[0] || null;
    },
    /**
     * Koja je forma na stranici? Prvo po adresi (urlSadrzi), pa po tekstu stranice (tekstSadrzi — SVI moraju postojati).
     * @param {Document|Element} [koren]
     */
    prepoznaj: function (koren) {
      koren = koren || document;
      var dok = koren.ownerDocument || koren;
      var adresa = String((dok.location && dok.location.href) || '').toLowerCase();
      var telo = koren.body || koren;
      var tekst = null;
      for (var i = 0; i < registar.length; i++) {
        var pr = registar[i].prepoznavanje || {};
        var urlovi = (pr.urlSadrzi || []).filter(Boolean);
        if (urlovi.some(function (u) { return adresa.indexOf(String(u).toLowerCase()) !== -1; })) return registar[i];
      }
      for (var j = 0; j < registar.length; j++) {
        var tekstovi = ((registar[j].prepoznavanje || {}).tekstSadrzi || []).filter(Boolean);
        if (!tekstovi.length) continue;
        if (tekst === null) tekst = U.zaPoredjenje(telo.textContent || '');
        if (tekstovi.every(function (t) { return tekst.indexOf(U.zaPoredjenje(t)) !== -1; })) return registar[j];
      }
      return null;
    }
  };

  // ------------------------------------------------------------------ PRONALAŽENJE POLJA
  function jeNasElement(el) {
    return !!(el.closest && el.closest('[' + UI_ATRIBUT + ']'));
  }

  function jeKontrola(el) {
    return !!(el && el.matches && el.matches(KONTROLE));
  }

  function posle(a, b) {
    // da li je b posle a u redosledu dokumenta
    return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  }

  /** Prva kontrola posle labele, u razumnoj blizini (isti red tabele / susedni elementi / roditelj). */
  function kontrolaPosleLabele(lab) {
    if (lab.tagName === 'LABEL' && lab.htmlFor) {
      var ciljno = (lab.ownerDocument || document).getElementById(lab.htmlFor);
      if (jeKontrola(ciljno)) return ciljno;
    }
    var unutra = lab.querySelector && lab.querySelector(KONTROLE);
    if (unutra && !jeNasElement(unutra)) return unutra;

    var opsezi = [];
    var red = lab.closest && lab.closest('tr');
    if (red) opsezi.push(red);
    var p = lab.parentElement;
    for (var n = 0; p && n < 3; n++, p = p.parentElement) {
      if (opsezi.indexOf(p) === -1) opsezi.push(p);
      if (p.tagName === 'TABLE' || p.tagName === 'FORM' || p.tagName === 'BODY') break;
    }
    for (var i = 0; i < opsezi.length; i++) {
      var kandidati = opsezi[i].querySelectorAll(KONTROLE);
      for (var k = 0; k < kandidati.length; k++) {
        if (posle(lab, kandidati[k]) && !jeNasElement(kandidati[k])) return kandidati[k];
      }
      if (opsezi[i].tagName === 'TR') break; // u tabeli ne bežimo iz reda labele
    }
    return null;
  }

  /** Sopstveni tekst elementa (bez teksta ugnježdenih kontrola, npr. opcija u <select>). */
  function tekstElementa(el) {
    if (el.querySelector && el.querySelector('select, textarea')) {
      var kopija = el.cloneNode(true);
      Array.prototype.forEach.call(kopija.querySelectorAll('select, textarea'), function (x) { x.remove(); });
      return kopija.textContent || '';
    }
    return el.textContent || '';
  }

  /**
   * Nalazi kontrolu po tekstu labele.
   * @param {string|string[]} labele — jedna ili više varijanti teksta labele
   * @param {Document|Element} [koren]
   */
  function pronadjiPoLabeli(labele, koren) {
    koren = koren || document;
    var ciljevi = [].concat(labele).filter(Boolean).map(U.zaLabelu);
    if (!ciljevi.length) return null;

    // a) atributi same kontrole: aria-label / placeholder / title
    var kontrole = koren.querySelectorAll(KONTROLE);
    for (var i = 0; i < kontrole.length; i++) {
      var c = kontrole[i];
      if (jeNasElement(c)) continue;
      var attr = [c.getAttribute('aria-label'), c.getAttribute('placeholder'), c.getAttribute('title')];
      for (var a = 0; a < attr.length; a++) {
        if (attr[a] && ciljevi.indexOf(U.zaLabelu(attr[a])) !== -1) return c;
      }
    }

    // b) tekstualni elementi: prvo tačno poklapanje, pa "Labela (dodatak)"
    var elementi = koren.querySelectorAll(TEKST_ELEMENTI);
    var prolazi = [
      function (t, cilj) { return t === cilj; },
      function (t, cilj) { return t.indexOf(cilj + ' (') === 0; }
    ];
    for (var pr = 0; pr < prolazi.length; pr++) {
      for (var e = 0; e < elementi.length; e++) {
        var el = elementi[e];
        if (jeNasElement(el)) continue;
        var t = U.zaLabelu(tekstElementa(el));
        if (!t || t.length > 80) continue;
        for (var ci = 0; ci < ciljevi.length; ci++) {
          if (prolazi[pr](t, ciljevi[ci])) {
            var nadjena = kontrolaPosleLabele(el);
            if (nadjena) return nadjena;
          }
        }
      }
    }
    return null;
  }

  /** Nalazi kontrolu za jedan unos FIELD_MAP-a. → { el, nacin: 'selektor'|'labela'|null, napomena } */
  function pronadjiPolje(unos, koren) {
    koren = koren || document;
    var napomena = '';
    if (unos.selektor) {
      var el = null;
      try { el = koren.querySelector(unos.selektor); } catch (e) { napomena = 'Neispravan selektor "' + unos.selektor + '". '; }
      if (el && !jeKontrola(el) && el.querySelector) el = el.querySelector(KONTROLE) || el; // selektor pokazuje na omotač
      if (el) return { el: el, nacin: 'selektor', napomena: napomena };
      napomena += 'Selektor "' + unos.selektor + '" nije pronađen, traženo po labeli. ';
    }
    if (unos.labela) {
      var poLabeli = pronadjiPoLabeli(unos.labela, koren);
      if (poLabeli) return { el: poLabeli, nacin: 'labela', napomena: napomena };
    }
    return { el: null, nacin: null, napomena: napomena };
  }

  // ------------------------------------------------------------------ UPIS VREDNOSTI
  function nativniSetter(el, vrednost) {
    var proto = el.tagName === 'TEXTAREA' ? root.HTMLTextAreaElement.prototype : root.HTMLInputElement.prototype;
    var opis = Object.getOwnPropertyDescriptor(proto, 'value');
    if (opis && opis.set) opis.set.call(el, vrednost);
    else el.value = vrednost;
  }

  function okini(el, dogadjaji) {
    (dogadjaji || ['input', 'change']).forEach(function (tip) {
      var ev = tip === 'blur' || tip === 'focus'
        ? new FocusEvent(tip, { bubbles: false })
        : new Event(tip, { bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
    });
  }

  /** Bira opciju u <select> po vrednosti ili tekstu (tolerantno: bez dijakritika/interpunkcije, delimično). */
  function izaberiOpciju(sel, vrednost) {
    var bezZnakova = function (s) { return U.zaPoredjenje(s).replace(/[^A-Z0-9]/g, ''); };
    var cilj = bezZnakova(vrednost);
    var opcije = Array.prototype.slice.call(sel.options);
    var nadjena = opcije.filter(function (o) { return o.value === vrednost || U.zaPoredjenje(o.text) === U.zaPoredjenje(vrednost); })[0];
    if (!nadjena && cilj.length >= 3) {
      nadjena = opcije.filter(function (o) { return bezZnakova(o.text) === cilj || bezZnakova(o.value) === cilj; })[0];
    }
    if (!nadjena && cilj.length >= 4) {
      var najbolja = null, duzina = 0;
      opcije.forEach(function (o) {
        var t = bezZnakova(o.text);
        if (t.length >= 4 && (t.indexOf(cilj) !== -1 || cilj.indexOf(t) !== -1) && t.length > duzina) { najbolja = o; duzina = t.length; }
      });
      nadjena = najbolja;
    }
    if (!nadjena) return false;
    sel.value = nadjena.value;
    return true;
  }

  function oznaci(el) {
    if (!el.hasAttribute('data-aimcs-qr-popunjeno')) {
      el.setAttribute('data-aimcs-qr-stari-stil', el.getAttribute('style') || '');
      el.addEventListener('input', function vrati(e) {
        if (!e.isTrusted) return; // naš upis ne skida oznaku, korisnikov da
        ukloniOznaku(el);
        el.removeEventListener('input', vrati);
      });
    }
    el.setAttribute('data-aimcs-qr-popunjeno', '1');
    el.style.setProperty('background-color', '#e3f6e8', 'important');
    el.style.setProperty('box-shadow', '0 0 0 2px #2e9e4f', 'important');
  }

  function ukloniOznaku(el) {
    if (!el.hasAttribute('data-aimcs-qr-popunjeno')) return;
    var stari = el.getAttribute('data-aimcs-qr-stari-stil');
    el.style.removeProperty('background-color');
    el.style.removeProperty('box-shadow');
    if (stari) el.setAttribute('style', stari);
    else if (!el.getAttribute('style')) el.removeAttribute('style');
    el.removeAttribute('data-aimcs-qr-popunjeno');
    el.removeAttribute('data-aimcs-qr-stari-stil');
  }

  /**
   * Upisuje vrednost u kontrolu i okida događaje (da bi reagovali onchange/oninput handleri stranice).
   * @returns {{status:string, poruka:string}}
   */
  function postaviVrednost(el, vrednost, dogadjaji) {
    vrednost = vrednost == null ? '' : String(vrednost);
    if (el.disabled) return { status: 'onemoguceno', poruka: 'Polje je onemogućeno (disabled) — nije menjano.' };
    if (el.readOnly && el.tagName !== 'SELECT') return { status: 'samo-za-citanje', poruka: 'Polje je samo za čitanje (readonly) — nije menjano.' };
    var poruka = '';
    if (el.tagName === 'SELECT') {
      if (!izaberiOpciju(el, vrednost)) return { status: 'opcija-nije-pronadjena', poruka: 'U padajućoj listi nema opcije "' + vrednost + '".' };
    } else if (el.type === 'checkbox') {
      el.checked = /^(1|DA|TRUE|X|ON)$/i.test(vrednost);
    } else if (el.type === 'radio') {
      var grupa = el.name ? (el.form || el.ownerDocument).querySelectorAll('input[type=radio][name="' + el.name + '"]') : [el];
      var cilj = U.zaPoredjenje(vrednost), izabran = null;
      Array.prototype.forEach.call(grupa, function (r) {
        var tekst = r.labels && r.labels[0] ? r.labels[0].textContent : (r.nextSibling && r.nextSibling.textContent) || '';
        if (U.zaPoredjenje(r.value) === cilj || U.zaPoredjenje(tekst) === cilj) izabran = r;
      });
      if (!izabran) return { status: 'opcija-nije-pronadjena', poruka: 'Nema radio opcije "' + vrednost + '".' };
      izabran.checked = true;
      el = izabran;
    } else {
      nativniSetter(el, vrednost);
      if (el.maxLength > 0 && vrednost.length > el.maxLength) {
        poruka = 'Vrednost (' + vrednost.length + ' znakova) je duža od dozvoljenih ' + el.maxLength + ' — proveriti.';
      }
    }
    okini(el, dogadjaji);
    oznaci(el);
    return { status: 'popunjeno', poruka: poruka };
  }

  /**
   * Popunjava formu podacima iz parsera, prema FIELD_MAP-u opisa forme.
   * @param {object} podaci — rezultat parsera (.podaci)
   * @param {object} forma — opis forme iz registra
   * @param {Document|Element} [koren]
   * @returns {{forma:string, stavke:Array, popunjeno:number, problema:number}}
   */
  function popuniFormu(podaci, forma, koren) {
    koren = koren || document;
    var stavke = [];
    Object.keys(forma.FIELD_MAP).forEach(function (kljuc) {
      var unos = forma.FIELD_MAP[kljuc];
      var labela = [].concat(unos.labela || kljuc)[0];
      var vrednost = typeof unos.vrednost === 'function' ? unos.vrednost(podaci) : podaci[unos.izvor || kljuc];
      var stavka = { kljuc: kljuc, labela: labela, vrednost: vrednost == null ? '' : String(vrednost), status: '', nacin: null, poruka: '', el: null };
      if (stavka.vrednost === '') {
        stavka.status = 'nema-podatka';
        stavka.poruka = 'QR kod ne sadrži ovaj podatak.';
        stavke.push(stavka);
        return;
      }
      var nadjeno = pronadjiPolje(unos, koren);
      stavka.nacin = nadjeno.nacin;
      stavka.el = nadjeno.el;
      if (!nadjeno.el) {
        stavka.status = 'polje-nije-pronadjeno';
        stavka.poruka = (nadjeno.napomena + 'Polje "' + labela + '" nije pronađeno na stranici.').trim();
      } else {
        var r = postaviVrednost(nadjeno.el, stavka.vrednost, unos.dogadjaji || forma.dogadjaji);
        stavka.status = r.status;
        stavka.poruka = (nadjeno.napomena + r.poruka).trim();
      }
      stavke.push(stavka);
    });
    return {
      forma: forma.id,
      stavke: stavke,
      popunjeno: stavke.filter(function (s) { return s.status === 'popunjeno'; }).length,
      problema: stavke.filter(function (s) { return s.status !== 'popunjeno' && s.status !== 'nema-podatka'; }).length
    };
  }

  /** Skida zelene oznake sa svih polja koja smo popunili. */
  function ukloniSveOznake(koren) {
    Array.prototype.forEach.call((koren || document).querySelectorAll('[data-aimcs-qr-popunjeno]'), ukloniOznaku);
  }

  NS.forme = forme;
  NS.filler = {
    KONTROLE: KONTROLE,
    UI_ATRIBUT: UI_ATRIBUT,
    pronadjiPoLabeli: pronadjiPoLabeli,
    pronadjiPolje: pronadjiPolje,
    postaviVrednost: postaviVrednost,
    popuniFormu: popuniFormu,
    ukloniSveOznake: ukloniSveOznake
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
