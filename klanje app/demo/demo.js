/* DEMO — logika panela za prezentaciju (nije deo ekstenzije). */
(function () {
  'use strict';
  var NS = window.AIMCS_QR;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // ---------- primeri (datumi su relativni u odnosu na danas, da bi "važeći" primeri uvek važili) ----------
  function datum(pomakDana) {
    var d = new Date();
    d.setDate(d.getDate() + pomakDana);
    return NS.util.formatDatum(d);
  }
  var PRIMERI = [
    {
      naziv: 'Stvarno uverenje (govedo, Arnautović)',
      opis: 'Tačan tekst sa stvarnog uverenja. Važi 02.11.–12.11.2026.',
      tekst: 'ELEKTRONSKO UVERENJE, SN101321839; IZDALA=PVS VS-ZOO-LEK D.O.O.; VAZI OD 02.11.2026 DO 12.11.2026; GOVECE; HID=705632003202; KOLICINA=1 ZIVOTINJA; ARNAUTOVIC MILAN; ZIVOTINJE ID=7128684283'
    },
    {
      naziv: 'Govedo — važi danas',
      opis: 'Isti format, datumi pomereni na danas (za prezentaciju posle 12.11.).',
      tekst: 'ELEKTRONSKO UVERENJE, SN101398452; IZDALA=VS VETERINA NIS D.O.O.; VAZI OD ' + datum(-2) + ' DO ' + datum(8) + '; GOVECE; HID=708123456789; KOLICINA=1 ZIVOTINJA; JOVANOVIC DRAGAN; ZIVOTINJE ID=7130012345'
    },
    {
      naziv: 'Svinje, 3 grla',
      opis: 'Više životinja na jednom uverenju → upisuje se prva, uz upozorenje.',
      tekst: 'ELEKTRONSKO UVERENJE, SN101402277; IZDALA=VS AGROVET; VAZI OD ' + datum(-1) + ' DO ' + datum(9) + '; SVINJE; HID=701234567890; KOLICINA=3 ZIVOTINJE; PETROVIC JOVANA; ZIVOTINJE ID=RS1011,RS1012,RS1013'
    },
    {
      naziv: 'ISTEKLO uverenje',
      opis: 'Važenje je prošlo → crveno upozorenje.',
      tekst: 'ELEKTRONSKO UVERENJE, SN101300001; IZDALA=PVS VS-ZOO-LEK D.O.O.; VAZI OD ' + datum(-15) + ' DO ' + datum(-5) + '; GOVECE; HID=705632003202; KOLICINA=1 ZIVOTINJA; MARKOVIC STEVAN; ZIVOTINJE ID=7128600001'
    },
    {
      naziv: 'Ovce, vlasnik pravno lice',
      opis: 'Naziv firme ide u Prezime, uz upozorenje.',
      tekst: 'ELEKTRONSKO UVERENJE, SN101411903; IZDALA=VS MLADENOVAC; VAZI OD ' + datum(0) + ' DO ' + datum(10) + '; OVCE; HID=704455667788; KOLICINA=1 ZIVOTINJA; AGRO MESO D.O.O.; ZIVOTINJE ID=RS9901'
    },
    {
      naziv: 'QR koji NIJE uverenje',
      opis: 'Npr. link sa ambalaže → jasna poruka, forma se ne dira.',
      tekst: 'https://www.example.com/proizvod/12345'
    }
  ];

  function qrSlika(tekst, celija) {
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    var qr = qrcode(0, 'M');
    qr.addData(tekst, 'Byte');
    qr.make();
    var img = new Image();
    img.src = qr.createDataURL(celija, celija * 4);
    img.alt = 'QR kod primera';
    return img;
  }

  function izaberiPrimer(i) {
    var p = PRIMERI[i];
    $('qr-tekst').value = p.tekst;
    Array.prototype.forEach.call($('primeri').children, function (b, j) { b.classList.toggle('izabran', j === i); });
    var mesto = $('qr-slika');
    mesto.innerHTML = '';
    mesto.appendChild(qrSlika(p.tekst, 3));
    $('qr-opis').innerHTML = '<b>' + esc(p.naziv) + '</b><br>' + esc(p.opis) + '<br>Kliknite "Popuni formu iz teksta" ili skenirajte ovaj QR kamerom (sa telefona/papira).';
  }

  PRIMERI.forEach(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = (i + 1) + '. ' + p.naziv;
    b.title = p.opis;
    b.addEventListener('click', function () { izaberiPrimer(i); });
    $('primeri').appendChild(b);

    var s = document.createElement('div');
    s.className = 'stampa-primer';
    s.appendChild(qrSlika(p.tekst, 6));
    s.insertAdjacentHTML('beforeend', '<p><b>Primer ' + (i + 1) + ': ' + esc(p.naziv) + '</b></p><p>' + esc(p.opis) + '</p>');
    $('stampa').appendChild(s);
  });
  $('stampa').insertAdjacentHTML('afterbegin', '<h2>AIMCS QR — primeri QR kodova za testiranje kamerom</h2>');

  // ---------- obaveštenje pri otvaranju forme ("Ne prikazuj više" se pamti u browseru) ----------
  var KLJUC_SAKRIVENO = 'aimcs-demo-obavestenje-sakriveno';

  function sakrivenoTrajno() {
    try { return localStorage.getItem(KLJUC_SAKRIVENO) === '1'; } catch (e) { return false; }
  }

  function zapamtiIzbor(sakrij) {
    try {
      if (sakrij) localStorage.setItem(KLJUC_SAKRIVENO, '1');
      else localStorage.removeItem(KLJUC_SAKRIVENO);
    } catch (e) { /* npr. privatni režim — samo se ne pamti */ }
  }

  function obavestenjeOtvoreno() {
    return !$('obavestenje').hidden;
  }

  window.demoOtvoriObavestenje = function () {
    $('ne-prikazuj').checked = sakrivenoTrajno();
    $('obavestenje').hidden = false;
    $('obavestenje').querySelector('.ob-podnozje .p-dugme').focus();
  };

  window.demoZatvoriObavestenje = function () {
    $('obavestenje').hidden = true;
  };

  window.demoSkenirajKamerom = function () {
    demoZatvoriObavestenje();
    if (NS.app) NS.app.otvoriKameru();                  // ugrađene skripte
    else {                                              // režim "ekstenzija": dugme dodaje ekstenzija
      var d = document.getElementById('aimcs-qr-dugme');
      if (d) d.click();
    }
  };

  // Kvačica se pamti odmah, pa važi bez obzira kako se obaveštenje zatvori (×, Esc, Zatvori).
  $('ne-prikazuj').addEventListener('change', function () { zapamtiIzbor(this.checked); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && obavestenjeOtvoreno()) demoZatvoriObavestenje();
  });

  function poruka(tekst, tip) {
    $('p-poruka').textContent = tekst;
    $('p-poruka').className = 'p-poruka ' + (tip || '');
  }

  // Poslednje skeniranje: vrsta, važenje i količina nisu polja forme, a čuvaju se u bazi pri SNIMI.
  var poslednjeSkeniranje = null;

  // Posle uspešnog popunjavanja obaveštenje se sklanja, da se vidi popunjena forma i izveštaj.
  document.addEventListener('aimcs-qr:popunjeno', function (e) {
    try { poslednjeSkeniranje = JSON.parse(e.detail).podaci; } catch (x) { /* */ }
    poruka('');
    demoZatvoriObavestenje();
  });

  window.demoPopuni = function () {
    var t = $('qr-tekst').value;
    if (!t.trim()) { poruka('Prvo izaberite primer ili nalepite tekst.', 'greska'); return; }
    if (NS.app) {
      var r = NS.app.obradiTekst(t);
      if (!r.ok) poruka('✘ ' + r.poruka, 'greska');
      return;
    }
    // Režim "ekstenzija": ugrađene skripte nisu učitane, panel radi direktno preko parsera/popunjavača.
    var rez = NS.parser.parsirajUverenje(t);
    if (!rez.ok) { poruka('✘ ' + rez.greske.join(' '), 'greska'); return; }
    NS.filler.popuniFormu(rez.podaci, NS.forme.poId('klanje'), document);
    poslednjeSkeniranje = rez.podaci;
    poruka('');
    demoZatvoriObavestenje();
  };

  window.demoOcisti = function () {
    poslednjeSkeniranje = null;
    document.forms.KLANJE_FORMA.reset();
    NS.filler.ukloniSveOznake(document);
    var izv = document.getElementById('aimcs-qr-izvestaj');
    if (izv) izv.remove();
    poruka('');
  };

  // =====================================================================================
  //  DEMO BAZA (XAMPP: PHP + MySQL) — api/sacuvaj.php (POST) i api/istorija.php (GET)
  //  NIJE AIMCS: čuva samo istoriju naših test-skeniranja u lokalnoj bazi aimcs_qr_demo.
  // =====================================================================================
  // Adresa PHP API-ja:
  //  - demo otvoren preko XAMPP-a (http://localhost/aimcs-qr/demo/…) → isti server, relativna putanja;
  //  - demo otvoren preko POKRENI-DEMO.bat (port 8765, bez PHP-a) ili sa diska → XAMPP na localhost/aimcs-qr.
  //  Ako je projekat u htdocs pod drugim imenom, promenite XAMPP_API.
  var XAMPP_API = 'http://localhost/aimcs-qr/api/';
  var API_URL = /^https?:$/.test(location.protocol) && location.port !== '8765' ? '../api/' : XAMPP_API;
  var ISTORIJA_LIMIT = 20;

  /** Poziv API-ja → Promise sa JSON odgovorom ({ok:true,…}) ili Error sa razumljivom porukom. */
  function api(putanja, opcije) {
    return fetch(API_URL + putanja, Object.assign({ cache: 'no-store' }, opcije)).then(function (r) {
      return r.text().then(function (t) {
        var j;
        try { j = JSON.parse(t); } catch (e) {
          throw new Error(r.status === 404 || r.status === 403
            ? 'PHP fajlovi nisu pronađeni (' + API_URL + putanja + '). Da li je projekat u htdocs\\aimcs-qr i demo otvoren preko http://localhost/aimcs-qr/…?'
            : 'Server nije vratio ispravan odgovor (HTTP ' + r.status + '). Da li Apache u XAMPP-u izvršava PHP?');
        }
        if (!j.ok) throw new Error(j.greska || ('Greška HTTP ' + r.status));
        return j;
      });
    }, function () {
      throw new Error(location.protocol === 'file:'
        ? 'Demo je otvoren direktno sa diska — baza radi samo preko http://localhost/aimcs-qr/demo/demo-aimcs-klanje.html (XAMPP).'
        : 'Nema veze sa demo bazom (' + API_URL + '). Proverite: 1) da li je projekat kopiran u C:\\xampp\\htdocs\\aimcs-qr ' +
          '(najčešći uzrok), 2) da li je Apache pokrenut u XAMPP Control Panel-u. Provera: otvorite ' + API_URL + 'istorija.php');
    });
  }

  function datumIzBaze(iso) { // "2026-11-12" → "12.11.2026"; "2026-11-06 19:13:39" → "06.11.2026 19:13"
    if (!iso) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(iso);
    return m ? m[3] + '.' + m[2] + '.' + m[1] + (m[4] ? ' ' + m[4] + ':' + m[5] : '') : iso;
  }

  function prikaziDijalog(naslov, porukaHtml, sadrzaj) {
    $('snimi-naslov').textContent = naslov;
    $('snimi-poruka').innerHTML = porukaHtml || '';
    $('snimi-sadrzaj').textContent = sadrzaj || '';
    $('snimi-dijalog').hidden = false;
  }

  window.demoSnimi = function () {
    var f = document.forms.KLANJE_FORMA;
    var v = function (ime) { return f[ime].value.trim(); };

    // Vrednosti iz FORME (veterinar ih je možda ispravio posle skeniranja)…
    var podaci = {
      brojUverenja: v('P_BR_UVERENJA'),
      brojZivotinje: v('P_BR_ZIVOTINJE'),
      idGazdinstva: v('P_HID'),
      izdala: v('P_IZDATO_OD_VS'),
      prezime: v('P_PREZIME'),
      ime: v('P_IME'),
      vaziOd: '', vaziDo: '', vrstaZivotinje: '', kolicina: null
    };
    // …plus podaci koji postoje samo u QR kodu — ako forma i dalje odgovara skeniranom uverenju.
    var s = poslednjeSkeniranje;
    if (s && s.brojUverenja === podaci.brojUverenja) {
      podaci.vaziOd = s.vaziOd; podaci.vaziDo = s.vaziDo;
      podaci.vrstaZivotinje = s.vrstaZivotinje; podaci.kolicina = s.kolicina;
    }

    if (!podaci.brojUverenja || !podaci.idGazdinstva) {
      prikaziDijalog('✘ Nije snimljeno', '<p class="snimi-greska">Broj zdravstvenog uverenja i ID broj gazdinstva su obavezni. Skenirajte QR kod ili ih unesite.</p>');
      return;
    }

    // Ostala obavezna polja forme (u pravom AIMCS-u bi blokirala snimanje; u demou samo upozoravamo).
    var nedostaje = [];
    Array.prototype.forEach.call(f.querySelectorAll('input[type=text]'), function (el) {
      var lbl = el.closest('td').previousElementSibling;
      if (lbl && lbl.querySelector('.obavezno') && !el.value.trim()) nedostaje.push(lbl.textContent.replace('*', '').trim());
    });

    var dugme = f.SNIMI;
    dugme.disabled = true;
    dugme.value = 'SNIMAM…';
    api('sacuvaj.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(podaci)
    }).then(function (j) {
      var z = j.zapis;
      var html = '<p class="snimi-ok">✔ Snimljeno u demo bazu — zapis #' + j.id + ', ' + esc(datumIzBaze(z.datum_skeniranja)) + '</p>';
      if (j.prethodnoSnimljeno > 0) {
        html += '<div class="snimi-upozorenje">⚠ Ovo uverenje (' + esc(z.broj_uverenja) + ') za ovu životinju je već snimljeno ' +
          j.prethodnoSnimljeno + (j.prethodnoSnimljeno === 1 ? ' put' : ' puta') + ' ranije.</div>';
      }
      if (nedostaje.length) {
        html += '<div class="snimi-upozorenje">U pravom AIMCS-u bila bi obavezna i polja: ' + esc(nedostaje.join(', ')) + '.</div>';
      }
      prikaziDijalog('Snimljeno', html, [
        'Broj uverenja   ' + z.broj_uverenja, 'Broj životinje  ' + (z.broj_zivotinje || ''), 'ID gazdinstva   ' + z.id_gazdinstva,
        'Vlasnik         ' + [z.prezime, z.ime].filter(Boolean).join(' '), 'Vrsta           ' + (z.vrsta_zivotinje || '') + (z.kolicina ? ', ' + z.kolicina + ' kom.' : ''),
        'Važi            ' + (z.vazi_od ? datumIzBaze(z.vazi_od) + ' – ' + datumIzBaze(z.vazi_do) : '—'), 'Izdala          ' + (z.izdala || '')
      ].join('\n'));
      demoOcisti(); // forma spremna za sledeću životinju
      demoOsveziIstoriju(j.id);
    }, function (greska) {
      prikaziDijalog('✘ Nije snimljeno', '<p class="snimi-greska">' + esc(greska.message) + '</p><p class="sitno">Podaci su ostali u formi.</p>');
    }).then(function () {
      dugme.disabled = false;
      dugme.value = 'SNIMI';
    });
  };

  /** Učitava poslednjih ISTORIJA_LIMIT zapisa u tabelu ispod forme. noviId = red koji se istakne. */
  window.demoOsveziIstoriju = function (noviId) {
    var telo = $('istorija-telo');
    var status = $('istorija-status');
    status.className = 'istorija-status';
    status.textContent = 'Učitavam…';
    return api('istorija.php?limit=' + ISTORIJA_LIMIT).then(function (j) {
      var d = new Date();
      var danas = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      telo.innerHTML = j.zapisi.length ? j.zapisi.map(function (z) {
        var isteklo = z.vazi_do && z.vazi_do < danas;
        return '<tr' + (z.id === noviId ? ' class="nov"' : '') + '>' +
          '<td class="br">' + z.id + '</td>' +
          '<td>' + esc(datumIzBaze(z.datum_skeniranja)) + '</td>' +
          '<td>' + esc(z.broj_uverenja) + '</td>' +
          '<td>' + esc(z.broj_zivotinje || '') + '</td>' +
          '<td>' + esc(z.vrsta_zivotinje || '') + (z.kolicina > 1 ? ' (' + z.kolicina + ')' : '') + '</td>' +
          '<td>' + esc(z.id_gazdinstva) + '</td>' +
          '<td>' + esc([z.prezime, z.ime].filter(Boolean).join(' ')) + '</td>' +
          '<td' + (isteklo ? ' class="isteklo" title="Uverenje je isteklo"' : '') + '>' + esc(datumIzBaze(z.vazi_do)) + '</td>' +
          '<td>' + esc(z.izdala || '') + '</td></tr>';
      }).join('') : '<tr><td colspan="9" class="istorija-prazno">Još nema snimljenih skeniranja. Skenirajte uverenje i kliknite SNIMI.</td></tr>';
      var sada = new Date();
      status.textContent = 'Prikazano ' + j.prikazano + ' od ' + j.ukupno + ' · osveženo ' +
        ('0' + sada.getHours()).slice(-2) + ':' + ('0' + sada.getMinutes()).slice(-2) + ':' + ('0' + sada.getSeconds()).slice(-2);
    }, function (greska) {
      status.className = 'istorija-status greska';
      status.textContent = 'Baza nije dostupna';
      telo.innerHTML = '<tr><td colspan="9" class="istorija-prazno greska">✘ ' + esc(greska.message) +
        '<br><span class="sitno">Forma i skeniranje rade i bez baze; samo se istorija ne čuva. Uputstvo: README, odeljak „Demo baza“.</span></td></tr>';
    });
  };

  // ---------- režim ----------
  var ext = window.DEMO_REZIM_EKSTENZIJA;
  $('rezim').innerHTML = ext
    ? 'Režim: <b>instalirana ekstenzija</b> (<a href="?">prebaci na ugrađene skripte</a>)'
    : 'Režim: ugrađene skripte (<a href="?ekstenzija=1">testiraj instaliranu ekstenziju</a>)';
  if (ext) {
    setTimeout(function () {
      if (!document.documentElement.hasAttribute('data-aimcs-qr')) {
        var tekst = 'Ekstenzija nije aktivna na ovoj stranici. Instalirajte je (README) i, za otvaranje sa diska, uključite "Allow access to file URLs".';
        poruka(tekst, 'greska');
        $('rezim').insertAdjacentHTML('beforeend', ' — <b style="color:#a31515">ekstenzija NIJE aktivna</b>');
      }
    }, 1500);
  }

  izaberiPrimer(0);
  demoOsveziIstoriju();
  if (!sakrivenoTrajno()) demoOtvoriObavestenje();
})();
