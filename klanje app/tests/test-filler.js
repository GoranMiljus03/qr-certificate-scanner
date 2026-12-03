/* Testovi popunjavanja forme. Pokreću se iz tests/testovi.html (koristi skriveni <div id="pesak">). */
(function () {
  'use strict';
  var test = MiniTest.test.bind(null, 'Popunjavanje forme (FIELD_MAP klanja)');
  var NS = AIMCS_QR;
  var pesak = function () { return document.getElementById('pesak'); };
  var podaci = function () { return NS.parser.parsirajUverenje(window.PRIMER_STVARNI).podaci; };
  var klanje = function () { return NS.forme.poId('klanje'); };
  var v = function (sel) { return pesak().querySelector(sel).value; };

  // Struktura tipična za staru PL/SQL stranicu: tabela, labela u jednoj ćeliji, polje u sledećoj.
  var PLSQL_TABELA =
    '<form><table>' +
    '<tr><td class="lbl">Broj zdravstvenog uverenja:</td><td><input name="P_A"></td>' +
    '    <td><font size="2">Broj životinje</font></td><td><input name="P_B"></td></tr>' +
    '<tr><td><b>ID broj gazdinstva</b> *</td><td><input name="P_C" maxlength="12"></td></tr>' +
    '<tr><td>Prezime</td><td><input name="P_D"></td><td>Ime</td><td><input name="P_E"></td></tr>' +
    '<tr><td>Ulica/kućni broj</td><td><input name="P_F"></td></tr>' +
    '<tr><td>Izdato od VS</td><td><input name="P_G"></td></tr>' +
    '<tr><td>ID broj klanice</td><td><input name="P_H"></td><td>Naziv klanice</td><td><input name="P_H2"></td></tr>' +
    '<tr><td>Datum klanja</td><td><input name="P_I"></td></tr>' +
    '<tr><td colspan="4"><input type="button" value="SNIMI"></td></tr>' +
    '</table></form>';

  test('PL/SQL tabela: svih 6 polja iz QR koda popunjeno po labeli', function (assert) {
    pesak().innerHTML = PLSQL_TABELA;
    var iz = NS.filler.popuniFormu(podaci(), klanje(), pesak());
    assert.equal(iz.popunjeno, 6, JSON.stringify(iz.stavke.map(function (s) { return s.kljuc + ':' + s.status; })));
    assert.equal(iz.problema, 0);
    assert.equal(v('[name=P_A]'), '101321839');
    assert.equal(v('[name=P_B]'), '7128684283');
    assert.equal(v('[name=P_C]'), '705632003202');
    assert.equal(v('[name=P_D]'), 'ARNAUTOVIC');
    assert.equal(v('[name=P_E]'), 'MILAN');
    assert.equal(v('[name=P_G]'), 'PVS VS-ZOO-LEK D.O.O.');
    assert.ok(iz.stavke.every(function (s) { return s.nacin === 'labela'; }));
  });

  test('Ručna polja (ulica, klanica, datum) ostaju netaknuta', function (assert) {
    pesak().innerHTML = PLSQL_TABELA;
    NS.filler.popuniFormu(podaci(), klanje(), pesak());
    ['P_F', 'P_H', 'P_H2', 'P_I'].forEach(function (n) { assert.equal(v('[name=' + n + ']'), '', n); });
  });

  test('Okidaju se input i change događaji (za onchange handlere stranice)', function (assert) {
    pesak().innerHTML = PLSQL_TABELA;
    var dogadjaji = [];
    var hid = pesak().querySelector('[name=P_C]');
    hid.addEventListener('input', function () { dogadjaji.push('input'); });
    hid.onchange = function () { dogadjaji.push('change:' + this.value); }; // stil starih stranica
    NS.filler.popuniFormu(podaci(), klanje(), pesak());
    assert.deepEqual(dogadjaji, ['input', 'change:705632003202']);
  });

  test('Popunjena polja su zeleno označena; oznaka se skida', function (assert) {
    pesak().innerHTML = PLSQL_TABELA;
    NS.filler.popuniFormu(podaci(), klanje(), pesak());
    assert.equal(pesak().querySelectorAll('[data-aimcs-qr-popunjeno]').length, 6);
    NS.filler.ukloniSveOznake(pesak());
    assert.equal(pesak().querySelectorAll('[data-aimcs-qr-popunjeno]').length, 0);
    assert.ok(!pesak().querySelector('[name=P_A]').getAttribute('style'), 'stil vraćen na originalni (prazan)');
  });

  test('<label for> raspored + "Izdato od VS" kao padajuća lista (tolerantno poklapanje)', function (assert) {
    pesak().innerHTML =
      '<div><label for="x1">Broj zdravstvenog uverenja</label><input id="x1"></div>' +
      '<div><label for="x2">Broj životinje:</label><input id="x2"></div>' +
      '<div><label>ID broj gazdinstva <input id="x3"></label></div>' +
      '<div><label for="x4">Prezime</label><input id="x4"> <label for="x5">Ime</label><input id="x5"></div>' +
      '<div><label for="x6">Izdato od VS</label><select id="x6"><option value="">--</option>' +
      '<option value="17">VS VET-PLUS</option><option value="23">VS ZOO-LEK DOO</option></select></div>';
    var iz = NS.filler.popuniFormu(podaci(), klanje(), pesak());
    assert.equal(iz.popunjeno, 6, JSON.stringify(iz.stavke.map(function (s) { return s.kljuc + ':' + s.status + ' ' + s.poruka; })));
    assert.equal(v('#x3'), '705632003202');
    assert.equal(v('#x4'), 'ARNAUTOVIC');
    assert.equal(v('#x5'), 'MILAN');
    assert.equal(v('#x6'), '23', 'izabrana opcija "VS ZOO-LEK DOO"');
  });

  test('Selektor iz FIELD_MAP-a ima prednost nad labelom', function (assert) {
    pesak().innerHTML =
      '<table><tr><td>Prezime</td><td><input id="pogresno"></td></tr></table><input id="P_PREZIME_PRAVO">';
    var forma = { id: 't', FIELD_MAP: { prezime: { labela: 'Prezime', selektor: '#P_PREZIME_PRAVO' } } };
    var iz = NS.filler.popuniFormu(podaci(), forma, pesak());
    assert.equal(iz.stavke[0].nacin, 'selektor');
    assert.equal(v('#P_PREZIME_PRAVO'), 'ARNAUTOVIC');
    assert.equal(v('#pogresno'), '');
  });

  test('Pogrešan selektor → rezervno po labeli, uz napomenu', function (assert) {
    pesak().innerHTML = '<table><tr><td>Prezime</td><td><input id="p"></td></tr></table>';
    var forma = { id: 't', FIELD_MAP: { prezime: { labela: 'Prezime', selektor: '#NE_POSTOJI' } } };
    var iz = NS.filler.popuniFormu(podaci(), forma, pesak());
    assert.equal(iz.stavke[0].status, 'popunjeno');
    assert.equal(iz.stavke[0].nacin, 'labela');
    assert.ok(/nije pronađen/.test(iz.stavke[0].poruka));
  });

  test('Readonly polje se ne menja; nepostojeće polje se prijavljuje (bez pada)', function (assert) {
    pesak().innerHTML = '<table><tr><td>Prezime</td><td><input id="p" readonly value="STARO"></td></tr></table>';
    var iz = NS.filler.popuniFormu(podaci(), klanje(), pesak());
    var prez = iz.stavke.filter(function (s) { return s.kljuc === 'prezime'; })[0];
    assert.equal(prez.status, 'samo-za-citanje');
    assert.equal(v('#p'), 'STARO');
    var br = iz.stavke.filter(function (s) { return s.kljuc === 'brojUverenja'; })[0];
    assert.equal(br.status, 'polje-nije-pronadjeno');
  });

  test('"Ime" ne hvata polje "Prezime" (tačno poklapanje labela)', function (assert) {
    pesak().innerHTML = '<table><tr><td>Prezime</td><td><input id="a"></td></tr><tr><td>Ime oca</td><td><input id="b"></td></tr></table>';
    var el = NS.filler.pronadjiPoLabeli('Ime', pesak());
    assert.equal(el, null);
  });

  test('Prepoznavanje forme po tekstu stranice', function (assert) {
    pesak().innerHTML = PLSQL_TABELA;
    var f = NS.forme.prepoznaj(pesak());
    assert.ok(f && f.id === 'klanje', 'očekivana forma klanje');
    pesak().innerHTML = '<table><tr><td>Prezime</td><td><input></td></tr></table>';
    assert.equal(NS.forme.prepoznaj(pesak()), null);
  });
})();
