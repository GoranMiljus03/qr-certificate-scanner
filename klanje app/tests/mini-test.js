/*
 * Minimalni test-runner koji radi u browseru (bez Node.js / npm).
 * Otvorite tests/testovi.html u Chrome-u — rezultati se prikazuju na stranici.
 */
(function () {
  'use strict';
  var testovi = [];

  function prikaz(v) {
    try { return JSON.stringify(v); } catch (e) { return String(v); }
  }

  function jednako(a, b) {
    return prikaz(a) === prikaz(b);
  }

  var assert = {
    equal: function (stvarno, ocekivano, poruka) {
      if (stvarno !== ocekivano) {
        throw new Error((poruka ? poruka + ': ' : '') + 'očekivano ' + prikaz(ocekivano) + ', dobijeno ' + prikaz(stvarno));
      }
    },
    deepEqual: function (stvarno, ocekivano, poruka) {
      if (!jednako(stvarno, ocekivano)) {
        throw new Error((poruka ? poruka + ': ' : '') + '\n  očekivano ' + prikaz(ocekivano) + '\n  dobijeno  ' + prikaz(stvarno));
      }
    },
    ok: function (uslov, poruka) {
      if (!uslov) throw new Error(poruka || 'uslov nije ispunjen');
    },
    /** Proverava samo navedene ključeve objekta. */
    sadrzi: function (obj, ocekivano, poruka) {
      Object.keys(ocekivano).forEach(function (k) {
        if (!jednako(obj[k], ocekivano[k])) {
          throw new Error((poruka ? poruka + ': ' : '') + 'polje "' + k + '" očekivano ' + prikaz(ocekivano[k]) + ', dobijeno ' + prikaz(obj[k]));
        }
      });
    }
  };

  function test(grupa, naziv, fn) {
    testovi.push({ grupa: grupa, naziv: naziv, fn: fn });
  }

  async function pokreni() {
    var rezultati = [];
    for (var i = 0; i < testovi.length; i++) {
      var t = testovi[i];
      try {
        await t.fn(assert);
        rezultati.push({ grupa: t.grupa, naziv: t.naziv, ok: true });
      } catch (e) {
        rezultati.push({ grupa: t.grupa, naziv: t.naziv, ok: false, greska: (e && e.message) || String(e) });
      }
    }
    prikazi(rezultati);
    window.REZULTATI_TESTOVA = {
      ukupno: rezultati.length,
      prosli: rezultati.filter(function (r) { return r.ok; }).length,
      pali: rezultati.filter(function (r) { return !r.ok; })
    };
    return window.REZULTATI_TESTOVA;
  }

  function prikazi(rezultati) {
    var el = document.getElementById('rezultati');
    var prosli = rezultati.filter(function (r) { return r.ok; }).length;
    var html = '<h2 class="' + (prosli === rezultati.length ? 'ok' : 'pao') + '">' +
      prosli + ' / ' + rezultati.length + ' testova prošlo</h2>';
    var grupa = null;
    rezultati.forEach(function (r) {
      if (r.grupa !== grupa) { grupa = r.grupa; html += '<h3>' + grupa + '</h3>'; }
      html += '<div class="t ' + (r.ok ? 'ok' : 'pao') + '">' + (r.ok ? '✔ ' : '✘ ') + esc(r.naziv) +
        (r.ok ? '' : '<pre>' + esc(r.greska) + '</pre>') + '</div>';
    });
    el.innerHTML = html;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  window.MiniTest = { test: test, pokreni: pokreni, assert: assert };
})();
