/*
 * AIMCS QR — ULAZNA TAČKA (content script). Učitava se POSLEDNJI, posle core/*.js i forms/*.js.
 *
 * Isti fajl koristi i demo stranica (demo/demo-aimcs-klanje.html), tako da demo pokazuje
 * tačno ono što radi ekstenzija.
 */
(function (root) {
  'use strict';
  var NS = root.AIMCS_QR;
  var html = document.documentElement;

  // Zaštita od duplog pokretanja (npr. demo stranica već ima ugrađene skripte, a instalirana je i ekstenzija).
  if (html.hasAttribute('data-aimcs-qr')) return;
  html.setAttribute('data-aimcs-qr', typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id ? 'ekstenzija' : 'ugradjeno');

  /**
   * Obrada pročitanog teksta: parsiranje → prepoznavanje forme → popunjavanje → izveštaj.
   * @returns {{ok:boolean, poruka?:string, rez?:object, izvestaj?:object}}
   */
  function obradiTekst(tekst) {
    var rez = NS.parser.parsirajUverenje(tekst);
    if (!rez.ok) {
      var kratko = String(tekst).replace(/\s+/g, ' ').slice(0, 70);
      return {
        ok: false,
        rez: rez,
        poruka: rez.jeUverenje
          ? 'Uverenje je pročitano, ali je nepotpuno: ' + rez.greske.join(' ')
          : 'Ovaj QR kod nije zdravstveno uverenje ("' + kratko + (tekst.length > 70 ? '…' : '') + '").'
      };
    }
    var forma = NS.forme.prepoznaj(document);
    var vazenje = NS.parser.proveriVazenje(rez.podaci);
    var izvestaj = forma ? NS.filler.popuniFormu(rez.podaci, forma, document) : null;
    NS.ui.prikaziIzvestaj({ rez: rez, vazenje: vazenje, forma: forma, izvestaj: izvestaj, naDijagnostiku: NS.dijagnostika.prikazi });
    // Signal stranici (koristi ga demo panel). detail je JSON tekst jer objekti ne prelaze iz "izolovanog sveta" ekstenzije.
    document.dispatchEvent(new CustomEvent('aimcs-qr:popunjeno', {
      detail: JSON.stringify({ podaci: rez.podaci, upozorenja: rez.upozorenja, vazenje: vazenje, forma: forma && forma.id, popunjeno: izvestaj && izvestaj.popunjeno })
    }));
    return { ok: true, rez: rez, izvestaj: izvestaj, forma: forma };
  }

  function otvoriKameru() {
    NS.ui.zatvoriIzvestaj();
    NS.kamera.otvori({ naTekst: obradiTekst, naDijagnostiku: NS.dijagnostika.prikazi });
  }

  /** Plutajuće dugme samo na stranicama koje liče na formu (bar 3 polja za unos) — da bi i tada postojao "Snimak polja". */
  function izgledaKaoForma() {
    return !!NS.forme.prepoznaj(document) ||
      document.querySelectorAll('input[type=text], input:not([type]), textarea, select').length >= 3;
  }

  function osvezi() {
    NS.ui.ubaciDugme(otvoriKameru, izgledaKaoForma());
  }

  osvezi();

  // Stare stranice ponekad delimično osvežavaju sadržaj — vraćamo dugme ako nestane.
  var tajmer = 0;
  new MutationObserver(function () {
    clearTimeout(tajmer);
    tajmer = setTimeout(osvezi, 300);
  }).observe(document.body || html, { childList: true, subtree: true });

  NS.app = { obradiTekst: obradiTekst, otvoriKameru: otvoriKameru };
})(typeof globalThis !== 'undefined' ? globalThis : this);
