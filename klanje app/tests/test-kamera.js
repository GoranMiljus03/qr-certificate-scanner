/* Testovi čitanja QR slike (jsQR) i dijagnostike. Pokreću se iz tests/testovi.html */
(function () {
  'use strict';
  var test = MiniTest.test.bind(null, 'Čitanje QR slike (jsQR) — kao sa kamere');
  var NS = AIMCS_QR;

  /** Crta QR kod teksta na platno, sa rotacijom, veličinom, šumom i kontrastom kao na snimku kamere. */
  function snimak(tekst, o) {
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    var qr = qrcode(0, 'M');
    qr.addData(tekst, 'Byte');
    qr.make();
    var n = qr.getModuleCount();
    var c = document.createElement('canvas');
    c.width = o.sirina || 1280; c.height = o.visina || 720;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = o.pozadina || '#8c8478';
    g.fillRect(0, 0, c.width, c.height);
    g.save();
    g.translate(c.width / 2, c.height / 2);
    g.rotate((o.ugao || 0) * Math.PI / 180);
    var m = o.modul || 6, vel = (n + 8) * m;
    g.fillStyle = o.papir || '#f2efe8';
    g.fillRect(-vel / 2, -vel / 2, vel, vel);
    g.fillStyle = o.mastilo || '#111';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (qr.isDark(y, x)) g.fillRect(-vel / 2 + (x + 4) * m, -vel / 2 + (y + 4) * m, m + 0.5, m + 0.5);
    }
    g.restore();
    if (o.sum) { // nasumični šum senzora, ±o.sum po pikselu (deterministički)
      var slika = g.getImageData(0, 0, c.width, c.height);
      var s = 12345;
      for (var i = 0; i < slika.data.length; i += 4) {
        s = (s * 1103515245 + 12345) & 0x7fffffff;
        var d = (s % (2 * o.sum)) - o.sum;
        slika.data[i] += d; slika.data[i + 1] += d; slika.data[i + 2] += d;
      }
      g.putImageData(slika, 0, 0);
    }
    return c;
  }

  /**
   * Čita platno ISTOM funkcijom kao petlja kamere (NS.kamera.procitajKadar), redom kroz sve strategije
   * — kao što petlja kamere radi u uzastopnim kadrovima (~0,5 s za ceo krug).
   */
  function procitaj(platno) {
    for (var i = 0; i < NS.kamera.STRATEGIJE.length; i++) {
      var kod = NS.kamera.procitajKadar(platno, platno.width, platno.height, NS.kamera.STRATEGIJE[i]);
      if (kod) return kod.data;
    }
    return null;
  }

  test('Stvarni primer: QR slika → jsQR → parser daje svih 10 polja', function (assert) {
    var tekst = procitaj(snimak(window.PRIMER_STVARNI, { ugao: 0 }));
    assert.equal(tekst, window.PRIMER_STVARNI, 'jsQR mora vratiti identičan tekst');
    var r = NS.parser.parsirajUverenje(tekst);
    assert.ok(r.ok);
    assert.sadrzi(r.podaci, { brojUverenja: '101321839', prezime: 'ARNAUTOVIC', ime: 'MILAN', idGazdinstva: '705632003202', brojZivotinje: '7128684283' });
  });

  test('Papir nakrivljen 15° + šum senzora + bled kontrast', function (assert) {
    var tekst = procitaj(snimak(window.PRIMER_STVARNI, { ugao: 15, sum: 25, mastilo: '#3a3a3a', papir: '#d9d4c8' }));
    assert.equal(tekst, window.PRIMER_STVARNI);
  });

  test('Mali QR u kadru (uverenje drži daleko od kamere, modul 3 piksela)', function (assert) {
    var tekst = procitaj(snimak(window.PRIMER_STVARNI, { ugao: -8, modul: 3 }));
    assert.equal(tekst, window.PRIMER_STVARNI);
  });

  test('Rezolucija slabije laptop kamere (640×480)', function (assert) {
    var tekst = procitaj(snimak(window.PRIMER_STVARNI, { sirina: 640, visina: 480, modul: 4, ugao: 5, sum: 15 }));
    assert.equal(tekst, window.PRIMER_STVARNI);
  });

  test('Dijakritici prolaze kroz QR (UTF-8)', function (assert) {
    var t = window.PRIMER_STVARNI.replace('ARNAUTOVIC MILAN', 'ĐORĐEVIĆ ŽIVKA');
    var tekst = procitaj(snimak(t, { ugao: 3 }));
    assert.equal(tekst, t);
    assert.equal(NS.parser.parsirajUverenje(tekst).podaci.prezime, 'ĐORĐEVIĆ');
  });

  test('Slabo svetlo: jak šum (±25) na ravnom papiru', function (assert) {
    assert.equal(procitaj(snimak(window.PRIMER_STVARNI, { sum: 25 })), window.PRIMER_STVARNI);
  });

  test('Najteži slučaj: mali QR (3 px/modul) + nakrivljen 10° + šum', function (assert) {
    assert.equal(procitaj(snimak(window.PRIMER_STVARNI, { modul: 3, ugao: 10, sum: 12 })), window.PRIMER_STVARNI);
  });

  test('Slika bez QR koda → ništa (bez lažnog čitanja)', function (assert) {
    var c = document.createElement('canvas'); c.width = 640; c.height = 480;
    var g = c.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, 640, 480);
    assert.equal(procitaj(c), null);
  });

  var testD = MiniTest.test.bind(null, 'Snimak polja (dijagnostika)');

  testD('Daje gotov FIELD_MAP sa selektorima i NE sadrži upisane podatke', function (assert) {
    var p = document.getElementById('pesak');
    p.innerHTML = '<form><table>' +
      '<tr><td>Broj zdravstvenog uverenja</td><td><input id="P_BR" name="P_BR" value="TAJNI-PODATAK-1"></td></tr>' +
      '<tr><td>Prezime</td><td><input name="P_PREZIME" value="TAJNI-PODATAK-2"></td></tr>' +
      '<tr><td>Datum klanja</td><td><input name="P_DK" placeholder="dd.mm.gggg"></td></tr>' +
      '<tr><td>ID broj klanice</td><td><input name="P_IDK"></td></tr>' +
      '<tr><td><input type="hidden" name="p_session" value="TAJNA-SESIJA"><input type="button" value="SNIMI"></td></tr></table></form>';
    var s = NS.dijagnostika.napraviSnimak();
    assert.ok(s.indexOf('TAJN') === -1, 'snimak sadrži vrednost polja!');
    assert.ok(s.indexOf('brojUverenja: { labela: "Broj zdravstvenog uverenja", selektor: "#P_BR" }') !== -1, 'nema selektora za broj uverenja');
    assert.ok(s.indexOf('prezime: { labela: "Prezime", selektor: "[name=\\"P_PREZIME\\"]" }') !== -1, 'nema selektora za prezime');
    assert.ok(/ime: \{ labela: "Ime", selektor: null \/\* NIJE PRONAĐENO \*\/ \}/.test(s), 'nepostojeće polje mora biti označeno');
    assert.ok(/P_DK\s+Datum klanja/.test(s), 'labela datuma treba da bude iz ćelije, ne placeholder');
    assert.ok(s.indexOf('?') === -1 || s.indexOf(location.search) === -1, 'adresa bez parametara');
    p.innerHTML = '';
  });
})();
