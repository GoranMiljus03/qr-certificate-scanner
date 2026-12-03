/* Testovi parsera QR koda. Pokreću se iz tests/testovi.html */
(function () {
  'use strict';
  var test = MiniTest.test.bind(null, 'Parser QR koda');
  var P = AIMCS_QR.parser;

  // STVARAN primer sa zdravstvenog uverenja (tačno kako ga daje QR kod)
  var STVARNI =
    'ELEKTRONSKO UVERENJE, SN101321839; IZDALA=PVS VS-ZOO-LEK D.O.O.; VAZI OD 02.11.2026 DO 12.11.2026; ' +
    'GOVECE; HID=705632003202; KOLICINA=1 ZIVOTINJA; ARNAUTOVIC MILAN; ZIVOTINJE ID=7128684283';

  test('Stvarni primer — svih 10 traženih polja', function (assert) {
    var r = P.parsirajUverenje(STVARNI);
    assert.ok(r.ok, 'ok=false, greške: ' + r.greske.join(' | '));
    assert.deepEqual(r.greske, []);
    assert.deepEqual(r.upozorenja, [], 'ne sme biti upozorenja za ispravan primer');
    assert.sadrzi(r.podaci, {
      brojUverenja: '101321839',
      izdala: 'PVS VS-ZOO-LEK D.O.O.',
      vaziOd: '02.11.2026',
      vaziDo: '12.11.2026',
      vrstaZivotinje: 'GOVECE',
      idGazdinstva: '705632003202',
      kolicina: 1,
      prezime: 'ARNAUTOVIC',
      ime: 'MILAN',
      brojZivotinje: '7128684283'
    });
  });

  test('Stvarni primer — dodatna polja (oznaka, ISO datumi, jedinica, vlasnik)', function (assert) {
    var p = P.parsirajUverenje(STVARNI).podaci;
    assert.sadrzi(p, {
      oznakaUverenja: 'SN101321839',
      vaziOdISO: '2026-11-02',
      vaziDoISO: '2026-11-12',
      jedinicaKolicine: 'ZIVOTINJA',
      vlasnik: 'ARNAUTOVIC MILAN',
      pravnoLice: false,
      brojeviZivotinja: ['7128684283'],
      ostalo: {}
    });
  });

  test('Stvarni primer prelomljen u više redova (kao u poruci)', function (assert) {
    var t = 'ELEKTRONSKO UVERENJE, SN101321839; IZDALA=PVS VS-ZOO-LEK D.O.O.;\n  VAZI OD 02.11.2026 DO 12.11.2026; GOVECE; HID=705632003202;\n  KOLICINA=1 ZIVOTINJA; ARNAUTOVIC MILAN; ZIVOTINJE ID=7128684283';
    var r = P.parsirajUverenje(t);
    assert.ok(r.ok);
    assert.sadrzi(r.podaci, { izdala: 'PVS VS-ZOO-LEK D.O.O.', vrstaZivotinje: 'GOVECE', prezime: 'ARNAUTOVIC', ime: 'MILAN', vaziDo: '12.11.2026' });
  });

  test('Druga vrsta, više grla, drugi vlasnik, druga ambulanta', function (assert) {
    var t = 'ELEKTRONSKO UVERENJE, SN200455120; IZDALA=VS VET-PLUS; VAZI OD 05.11.2026 DO 15.11.2026; SVINJE; ' +
      'HID=701234567890; KOLICINA=3 ZIVOTINJE; PETROVIC JOVANA; ZIVOTINJE ID=RS1111,RS2222,RS3333';
    var r = P.parsirajUverenje(t);
    assert.ok(r.ok);
    assert.sadrzi(r.podaci, {
      brojUverenja: '200455120', izdala: 'VS VET-PLUS', vrstaZivotinje: 'SVINJE', idGazdinstva: '701234567890',
      kolicina: 3, prezime: 'PETROVIC', ime: 'JOVANA', brojZivotinje: 'RS1111', brojeviZivotinja: ['RS1111', 'RS2222', 'RS3333']
    });
    assert.ok(r.upozorenja.some(function (u) { return /na 3 životinje —/.test(u); }), 'upozorenje za više grla');
  });

  test('Ispremeštan redosled delova (vlasnik pre vrste)', function (assert) {
    var t = 'ZIVOTINJE ID=7128684283; ARNAUTOVIC MILAN; HID=705632003202; OVCE; KOLICINA=1 ZIVOTINJA; ' +
      'VAZI OD 02.11.2026 DO 12.11.2026; IZDALA=PVS VS-ZOO-LEK D.O.O.; ELEKTRONSKO UVERENJE, SN101321839';
    var r = P.parsirajUverenje(t);
    assert.ok(r.ok);
    assert.sadrzi(r.podaci, { vrstaZivotinje: 'OVCE', prezime: 'ARNAUTOVIC', ime: 'MILAN', brojUverenja: '101321839', idGazdinstva: '705632003202' });
  });

  test('Dijakritici (Ž, Č) i mala slova u ključnim rečima', function (assert) {
    var t = 'Elektronsko uverenje, SN101321839; Izdala=PVS Zoo-Lek; Važi od 2.11.2026. do 12.11.2026.; GOVEČE; ' +
      'Hid=705632003202; Količina=2 životinje; ĐORĐEVIĆ ŽIVKA; Životinje ID=111 222';
    var r = P.parsirajUverenje(t);
    assert.ok(r.ok, r.greske.join('|'));
    assert.sadrzi(r.podaci, {
      vaziOd: '02.11.2026', vaziDo: '12.11.2026', vrstaZivotinje: 'GOVEČE', kolicina: 2,
      prezime: 'ĐORĐEVIĆ', ime: 'ŽIVKA', brojeviZivotinja: ['111', '222']
    });
  });

  test('Ceo tekst malim slovima (CapsLock + USB skener) → vraća se u velika', function (assert) {
    var r = P.parsirajUverenje(STVARNI.toLowerCase());
    assert.ok(r.ok);
    assert.sadrzi(r.podaci, { izdala: 'PVS VS-ZOO-LEK D.O.O.', prezime: 'ARNAUTOVIC', ime: 'MILAN', vrstaZivotinje: 'GOVECE' });
  });

  test('Višak razmaka, novi redovi umesto ";", završni ";" i navodnici', function (assert) {
    var t = '"  ELEKTRONSKO   UVERENJE,  SN 101321839\r\nIZDALA = PVS VS-ZOO-LEK D.O.O.\r\nVAZI OD 02.11.2026 DO 12.11.2026\r\n' +
      'GOVECE\r\nHID = 705632003202\r\nKOLICINA = 1 ZIVOTINJA\r\nARNAUTOVIC   MILAN\r\nZIVOTINJE ID = 7128684283; "';
    var r = P.parsirajUverenje(t);
    assert.ok(r.ok, r.greske.join('|'));
    assert.sadrzi(r.podaci, { brojUverenja: '101321839', izdala: 'PVS VS-ZOO-LEK D.O.O.', idGazdinstva: '705632003202', prezime: 'ARNAUTOVIC', ime: 'MILAN', brojZivotinje: '7128684283' });
  });

  test('Vlasnik sa 3 reči → poslednja je ime + upozorenje', function (assert) {
    var r = P.parsirajUverenje(STVARNI.replace('ARNAUTOVIC MILAN', 'MARKOVIC PETROVIC ANA'));
    assert.sadrzi(r.podaci, { prezime: 'MARKOVIC PETROVIC', ime: 'ANA' });
    assert.ok(r.upozorenja.length === 1 && /3 reči/.test(r.upozorenja[0]));
  });

  test('Vlasnik pravno lice (D.O.O.) → ceo naziv u prezime', function (assert) {
    var r = P.parsirajUverenje(STVARNI.replace('ARNAUTOVIC MILAN', 'AGRO MESO D.O.O.'));
    assert.sadrzi(r.podaci, { prezime: 'AGRO MESO D.O.O.', ime: '', pravnoLice: true, vrstaZivotinje: 'GOVECE' });
  });

  test('Vrsta koja nije u rečniku se ipak prepoznaje (uz upozorenje)', function (assert) {
    var r = P.parsirajUverenje(STVARNI.replace('GOVECE', 'LAME'));
    assert.sadrzi(r.podaci, { vrstaZivotinje: 'LAME', prezime: 'ARNAUTOVIC', ime: 'MILAN' });
    assert.ok(r.upozorenja.some(function (u) { return /nije u rečniku/.test(u); }));
  });

  test('Nepoznat dodatni KLJUČ=VREDNOST se čuva u "ostalo", ne kvari ostalo', function (assert) {
    var r = P.parsirajUverenje(STVARNI + '; ODREDISTE=KLANICA NOVI SAD; PREVOZNIK=PR TRANS');
    assert.ok(r.ok);
    assert.deepEqual(r.podaci.ostalo, { ODREDISTE: 'KLANICA NOVI SAD', PREVOZNIK: 'PR TRANS' });
    assert.sadrzi(r.podaci, { prezime: 'ARNAUTOVIC', vrstaZivotinje: 'GOVECE' });
  });

  test('Neispravan / tuđi QR kod → ok=false sa jasnom greškom', function (assert) {
    var r1 = P.parsirajUverenje('https://www.example.com/neki-link');
    assert.equal(r1.ok, false);
    assert.equal(r1.jeUverenje, false);
    assert.ok(r1.greske.length === 2);
    var r2 = P.parsirajUverenje('');
    assert.equal(r2.ok, false);
    var r3 = P.parsirajUverenje('7128684283'); // npr. 1D barkod ušne markice
    assert.equal(r3.ok, false);
  });

  test('Uverenje bez HID-a → greška (ne popunjava pogrešno)', function (assert) {
    var r = P.parsirajUverenje(STVARNI.replace('HID=705632003202; ', ''));
    assert.equal(r.ok, false);
    assert.ok(/HID/.test(r.greske[0]));
    assert.equal(r.jeUverenje, true);
  });

  test('Neispravan datum (31.02.) → upozorenje, ne pada', function (assert) {
    var r = P.parsirajUverenje(STVARNI.replace('02.11.2026', '31.02.2026'));
    assert.ok(r.ok);
    assert.equal(r.podaci.vaziOd, '');
    assert.ok(r.upozorenja.some(function (u) { return /važi od/.test(u); }));
  });

  test('Važenje: važi / poslednji dan / isteklo / još ne važi', function (assert) {
    var p = P.parsirajUverenje(STVARNI).podaci;
    var v1 = P.proveriVazenje(p, new Date(2026, 10, 6));
    assert.equal(v1.status, 'vazi'); assert.equal(v1.preostaloDana, 6);
    var v2 = P.proveriVazenje(p, new Date(2026, 10, 12, 23, 59));
    assert.equal(v2.status, 'vazi'); assert.equal(v2.preostaloDana, 0);
    var v3 = P.proveriVazenje(p, new Date(2026, 10, 13));
    assert.equal(v3.status, 'isteklo'); assert.equal(v3.preostaloDana, -1);
    var v4 = P.proveriVazenje(p, new Date(2026, 10, 1));
    assert.equal(v4.status, 'nije-pocelo');
    var v5 = P.proveriVazenje(P.parsirajUverenje(STVARNI.replace(/VAZI OD [^;]+;/, '')).podaci, new Date());
    assert.equal(v5.status, 'nepoznato');
  });

  window.PRIMER_STVARNI = STVARNI;
})();
