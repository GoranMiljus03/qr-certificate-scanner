/*
 * AIMCS QR — KORISNIČKI INTERFEJS na stranici:
 *   - dugme "Skeniraj QR kod" pored dugmeta SNIMI (ili plutajuće dugme ako SNIMI ne postoji),
 *   - panel sa izveštajem posle skeniranja (šta je popunjeno, važenje uverenja, upozorenja),
 *   - zajednički "Shadow DOM" omotač za modalne prozore (stilovi stare stranice ne utiču na naše i obrnuto).
 */
(function (root) {
  'use strict';
  var NS = (root.AIMCS_QR = root.AIMCS_QR || {});
  var UI_ATRIBUT = 'data-aimcs-qr-ui';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Zajednički stilovi za sve prozore u Shadow DOM-u
  var STIL = [
    ':host { all: initial; }',
    '* { box-sizing: border-box; font-family: "Segoe UI", Arial, sans-serif; }',
    '.pozadina { position: fixed; inset: 0; background: rgba(15,30,45,.55); z-index: 2147483646; display: flex; align-items: center; justify-content: center; }',
    '.prozor { background: #fff; color: #1d2733; border-radius: 10px; box-shadow: 0 12px 40px rgba(0,0,0,.35); width: min(720px, 94vw); max-height: 94vh; overflow: auto; font-size: 14px; }',
    '.zaglavlje { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: #1f4e79; color: #fff; border-radius: 10px 10px 0 0; }',
    '.zaglavlje h2 { margin: 0; font-size: 16px; font-weight: 600; }',
    '.x { background: transparent; border: 0; color: inherit; font-size: 22px; cursor: pointer; line-height: 1; padding: 0 4px; }',
    '.telo { padding: 14px 16px; }',
    '.dugme { border: 1px solid #1f4e79; background: #1f4e79; color: #fff; padding: 7px 14px; border-radius: 6px; cursor: pointer; font-size: 13px; }',
    '.dugme.sporedno { background: #fff; color: #1f4e79; }',
    '.dugme:disabled { opacity: .5; cursor: default; }',
    '.red { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }',
    '.mali { font-size: 12px; color: #5b6775; }',
    'textarea { width: 100%; font-family: Consolas, monospace; font-size: 12px; border: 1px solid #b9c3cf; border-radius: 6px; padding: 8px; resize: vertical; }',
    'select { font-size: 13px; padding: 4px; border: 1px solid #b9c3cf; border-radius: 6px; max-width: 100%; }',
    // panel izveštaja
    '.panel { position: fixed; right: 16px; bottom: 16px; width: min(460px, 94vw); max-height: 80vh; overflow: auto; z-index: 2147483645; background: #fff; color: #1d2733; border-radius: 10px; box-shadow: 0 8px 30px rgba(0,0,0,.3); font-size: 13px; border-top: 6px solid #2e9e4f; }',
    '.panel.upozorenje { border-top-color: #e08a00; } .panel.greska { border-top-color: #c62828; }',
    '.panel .zaglavlje { background: #f3f6f9; color: #1d2733; border-radius: 0; padding: 10px 14px; }',
    '.panel .zaglavlje h2 { font-size: 15px; }',
    '.vazenje { padding: 8px 10px; border-radius: 6px; margin: 0 0 10px; font-weight: 600; }',
    '.vazenje.vazi { background: #e3f6e8; color: #1b6b34; } .vazenje.isteklo, .vazenje.nije-pocelo { background: #fde7e7; color: #a31515; font-size: 15px; } .vazenje.nepoznato { background: #fff4dc; color: #8a5a00; }',
    'table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; }',
    'td, th { text-align: left; padding: 4px 6px; border-bottom: 1px solid #e6eaef; vertical-align: top; }',
    'th { font-size: 12px; color: #5b6775; font-weight: 600; }',
    '.st-ok { color: #1b7a3a; } .st-los { color: #c62828; font-weight: 600; } .st-nema { color: #8a96a3; }',
    'ul { margin: 4px 0 10px; padding-left: 18px; } li { margin: 2px 0; }',
    '.upoz li { color: #8a5a00; }',
    '.napomena { background: #f3f6f9; padding: 8px 10px; border-radius: 6px; font-size: 12px; }'
  ].join('\n');

  /** Napravi omotač sa Shadow DOM-om i vrati { host, koren }. */
  function napraviOmotac(id) {
    var stari = document.getElementById(id);
    if (stari) stari.remove();
    var host = document.createElement('div');
    host.id = id;
    host.setAttribute(UI_ATRIBUT, '');
    var koren = host.attachShadow({ mode: 'open' });
    var st = document.createElement('style');
    st.textContent = STIL;
    koren.appendChild(st);
    (document.body || document.documentElement).appendChild(host);
    return { host: host, koren: koren };
  }

  // ------------------------------------------------------------------ DUGME "Skeniraj QR kod"
  var ID_DUGMETA = 'aimcs-qr-dugme';

  /** Nalazi dugme SNIMI (button / input / link), bez obzira na velika-mala slova. */
  function nadjiSnimi(koren) {
    var kandidati = (koren || document).querySelectorAll('button, input[type=submit], input[type=button], input[type=image], a, [role=button]');
    for (var i = 0; i < kandidati.length; i++) {
      var el = kandidati[i];
      if (el.closest('[' + UI_ATRIBUT + ']')) continue;
      var tekst = NS.util.zaPoredjenje(el.value || el.textContent || el.getAttribute('alt') || el.getAttribute('title') || '');
      if (tekst === 'SNIMI') return el;
    }
    return null;
  }

  function napraviDugme(naKlik, plutajuce) {
    var b = document.createElement('button');
    b.type = 'button'; // VAŽNO: ne sme da pošalje formu
    b.id = ID_DUGMETA;
    b.setAttribute(UI_ATRIBUT, '');
    b.title = 'Pročitaj QR kod sa zdravstvenog uverenja kamerom i popuni formu';
    b.textContent = '📷 Skeniraj QR kod';
    var stil = 'all:initial;display:inline-block;cursor:pointer;font:600 13px "Segoe UI",Arial,sans-serif;' +
      'color:#fff;background:#2e7d32;border:1px solid #1b5e20;border-radius:4px;padding:4px 12px;margin:0 0 0 8px;' +
      'vertical-align:middle;line-height:1.6;white-space:nowrap;';
    if (plutajuce) stil += 'position:fixed;right:18px;bottom:18px;z-index:2147483644;padding:10px 16px;font-size:15px;border-radius:24px;box-shadow:0 4px 14px rgba(0,0,0,.3);';
    b.setAttribute('style', stil);
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      naKlik();
    });
    return b;
  }

  /**
   * Ubacuje dugme pored SNIMI. Ako SNIMI ne postoji, a dozvoljenoPlutajuce=true, dodaje plutajuće dugme.
   * Bezbedno je pozivati više puta (ne pravi duplikate).
   * @returns {'pored-snimi'|'plutajuce'|'postoji'|null}
   */
  function ubaciDugme(naKlik, dozvoljenoPlutajuce) {
    var postojece = document.getElementById(ID_DUGMETA);
    var snimi = nadjiSnimi(document);
    if (postojece) {
      // ako je ranije bilo plutajuće, a SNIMI se u međuvremenu pojavio — premesti
      if (snimi && postojece.style.position === 'fixed') postojece.remove();
      else return 'postoji';
    }
    if (snimi) {
      snimi.insertAdjacentElement('afterend', napraviDugme(naKlik, false));
      return 'pored-snimi';
    }
    if (dozvoljenoPlutajuce) {
      (document.body || document.documentElement).appendChild(napraviDugme(naKlik, true));
      return 'plutajuce';
    }
    return null;
  }

  // ------------------------------------------------------------------ PANEL IZVEŠTAJA
  var STATUS_TEKST = {
    'popunjeno': ['✔ popunjeno', 'st-ok'],
    'nema-podatka': ['— nema u QR kodu', 'st-nema'],
    'polje-nije-pronadjeno': ['✘ polje nije pronađeno', 'st-los'],
    'samo-za-citanje': ['✘ polje je zaključano', 'st-los'],
    'onemoguceno': ['✘ polje je onemogućeno', 'st-los'],
    'opcija-nije-pronadjena': ['✘ nema takve opcije', 'st-los']
  };

  /**
   * Prikazuje izveštaj posle obrade QR koda.
   * @param {object} o — { rez (parser), vazenje, forma (ili null), izvestaj (filler, ili null), naDijagnostiku }
   */
  function prikaziIzvestaj(o) {
    var omot = napraviOmotac('aimcs-qr-izvestaj');
    var p = o.rez.podaci;
    var problema = o.izvestaj ? o.izvestaj.problema : 0;
    var nivo = o.vazenje.status === 'isteklo' || o.vazenje.status === 'nije-pocelo' || !o.forma ? 'greska'
      : (problema || o.rez.upozorenja.length || o.vazenje.status === 'nepoznato') ? 'upozorenje' : '';

    var html = '<div class="panel ' + nivo + '" role="dialog" aria-label="Rezultat skeniranja">' +
      '<div class="zaglavlje"><h2>QR uverenje ' + esc(p.oznakaUverenja || p.brojUverenja) + '</h2>' +
      '<button class="x" title="Zatvori" data-akcija="zatvori">×</button></div><div class="telo">' +
      '<div class="vazenje ' + o.vazenje.status + '">' + esc(o.vazenje.poruka) + '</div>' +
      '<div class="mali">' + esc([p.vrstaZivotinje, p.kolicina != null ? p.kolicina + ' ' + (p.jedinicaKolicine || 'kom.').toLowerCase() : '', p.izdala].filter(Boolean).join(' · ')) + '</div>';

    if (o.forma && o.izvestaj) {
      html += '<table><tr><th>Polje forme</th><th>Vrednost</th><th>Status</th></tr>';
      o.izvestaj.stavke.forEach(function (s) {
        var st = STATUS_TEKST[s.status] || [s.status, ''];
        html += '<tr><td>' + esc(s.labela) + '</td><td>' + esc(s.vrednost) + '</td><td class="' + st[1] + '" title="' + esc(s.poruka) + '">' + st[0] + '</td></tr>';
      });
      html += '</table>';
      var poruke = o.izvestaj.stavke.filter(function (s) { return s.poruka && s.status !== 'nema-podatka'; })
        .map(function (s) { return s.labela + ': ' + s.poruka; });
      if (poruke.length) html += '<ul class="upoz">' + poruke.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    } else {
      html += '<p class="st-los">Forma na ovoj stranici nije prepoznata — podaci su pročitani, ali NISU upisani.</p>' +
        '<table>' + [['Broj uverenja', p.brojUverenja], ['Broj životinje', p.brojZivotinje], ['ID gazdinstva', p.idGazdinstva],
          ['Prezime', p.prezime], ['Ime', p.ime], ['Izdala', p.izdala]].map(function (r) {
          return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>';
        }).join('') + '</table>';
    }

    if (o.rez.upozorenja.length) {
      html += '<ul class="upoz">' + o.rez.upozorenja.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>';
    }
    html += '<div class="napomena">' + (o.forma
      ? '<b>Proverite podatke na formi, dopunite ručna polja i tek onda kliknite SNIMI.</b> Ekstenzija nikad sama ne snima.'
      : 'Ako ste na formi koja bi trebalo da bude podržana, kliknite "Snimak polja" i pošaljite tekst za podešavanje.') +
      '</div><div class="red" style="margin-top:10px">' +
      (o.naDijagnostiku ? '<button class="dugme sporedno" data-akcija="dijagnostika">Snimak polja (za podešavanje)</button>' : '') +
      '<button class="dugme" data-akcija="zatvori">U redu</button></div></div></div>';

    var div = document.createElement('div');
    div.innerHTML = html;
    omot.koren.appendChild(div);
    omot.koren.addEventListener('click', function (e) {
      var akcija = e.target && e.target.getAttribute && e.target.getAttribute('data-akcija');
      if (akcija === 'zatvori') omot.host.remove();
      if (akcija === 'dijagnostika') { omot.host.remove(); o.naDijagnostiku(); }
    });
    return omot;
  }

  function zatvoriIzvestaj() {
    var el = document.getElementById('aimcs-qr-izvestaj');
    if (el) el.remove();
  }

  /** Kratak zvučni signal pri uspešnom čitanju (kao kod ručnih skenera). */
  function bip() {
    try {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.frequency.value = 1500;
      g.gain.value = 0.08;
      osc.connect(g); g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
      osc.onended = function () { ctx.close(); };
    } catch (e) { /* zvuk nije bitan */ }
  }

  NS.ui = {
    UI_ATRIBUT: UI_ATRIBUT,
    esc: esc,
    napraviOmotac: napraviOmotac,
    nadjiSnimi: nadjiSnimi,
    ubaciDugme: ubaciDugme,
    prikaziIzvestaj: prikaziIzvestaj,
    zatvoriIzvestaj: zatvoriIzvestaj,
    bip: bip
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
