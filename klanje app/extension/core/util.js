/*
 * AIMCS QR — zajedničke pomoćne funkcije.
 * Učitava se PRVI (pre svih ostalih core/*.js fajlova), i u ekstenziji i u demo stranici i u testovima.
 * Sve ostale datoteke dele isti imenski prostor: globalThis.AIMCS_QR
 */
(function (root) {
  'use strict';
  var NS = (root.AIMCS_QR = root.AIMCS_QR || {});

  /** Uklanja srpske dijakritike: Č/Ć→C, Š→S, Ž→Z, Đ→DJ (i mala slova). */
  function bezDijakritika(s) {
    return String(s == null ? '' : s)
      .replace(/Đ/g, 'DJ')
      .replace(/đ/g, 'dj')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');
  }

  /**
   * Normalizacija za POREĐENJE teksta (ne za prikaz):
   * bez dijakritika, velika slova, jedan razmak, bez razmaka na krajevima.
   */
  function zaPoredjenje(s) {
    return bezDijakritika(s).replace(/ /g, ' ').toUpperCase().replace(/\s+/g, ' ').trim();
  }

  /** Normalizacija teksta labele: kao zaPoredjenje, plus bez završnih ":" i "*" (obavezna polja). */
  function zaLabelu(s) {
    return zaPoredjenje(s).replace(/[\s:*]+$/g, '').replace(/^[\s*]+/g, '').trim();
  }

  function dvaMesta(n) {
    return (n < 10 ? '0' : '') + n;
  }

  /** "2.11.2026" → { tekst: "02.11.2026", iso: "2026-11-02", datum: Date } ili null ako datum nije ispravan. */
  function parsirajDatum(d, m, g) {
    var dan = parseInt(d, 10), mes = parseInt(m, 10), god = parseInt(g, 10);
    if (!(dan >= 1 && dan <= 31 && mes >= 1 && mes <= 12 && god >= 2000 && god <= 2100)) return null;
    var datum = new Date(god, mes - 1, dan);
    if (datum.getDate() !== dan || datum.getMonth() !== mes - 1) return null; // npr. 31.02.
    return {
      tekst: dvaMesta(dan) + '.' + dvaMesta(mes) + '.' + god,
      iso: god + '-' + dvaMesta(mes) + '-' + dvaMesta(dan),
      datum: datum
    };
  }

  /** Date → "06.11.2026" */
  function formatDatum(datum) {
    return dvaMesta(datum.getDate()) + '.' + dvaMesta(datum.getMonth() + 1) + '.' + datum.getFullYear();
  }

  NS.util = {
    bezDijakritika: bezDijakritika,
    zaPoredjenje: zaPoredjenje,
    zaLabelu: zaLabelu,
    parsirajDatum: parsirajDatum,
    formatDatum: formatDatum
  };

  if (typeof module === 'object' && module.exports) module.exports = NS.util;
})(typeof globalThis !== 'undefined' ? globalThis : this);
