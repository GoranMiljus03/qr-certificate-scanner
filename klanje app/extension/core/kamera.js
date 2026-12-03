/*
 * AIMCS QR — PROZOR ZA SKENIRANJE KAMEROM (laptop kamera, USB web kamera ili telefon kao web kamera).
 *
 * Čita QR kod uživo pomoću biblioteke jsQR (extension/lib/jsQR.js, Apache 2.0).
 * Sva obrada je lokalna, u browseru — slika se nigde ne šalje.
 */
(function (root) {
  'use strict';
  var NS = (root.AIMCS_QR = root.AIMCS_QR || {});
  var KLJUC_KAMERE = 'aimcs-qr-kamera'; // izabrana kamera se pamti (localStorage stranice)
  var INTERVAL_MS = 120;                // koliko često se analizira slika
  var MAKS_STRANICA = 1280;             // veća slika se smanjuje radi brzine

  var aktivan = null; // trenutno otvoren prozor (samo jedan)

  /*
   * Strategije čitanja kadra — petlja ih SMENJUJE (jedna po kadru), pa je trošak isti kao jedno čitanje.
   * Izmereno testovima (tests/test-kamera.js) na QR kodu uverenja (57×57 modula):
   *   - "ceo kadar" ne čita mali QR (3–4 px po modulu) ni zašumljenu sliku (slabo svetlo);
   *   - "sredina 2×" čita mali QR i slabiju kameru (640×480);
   *   - "ublažen šum" (blur 1px) čita zašumljenu sliku.
   */
  var STRATEGIJE = [
    { naziv: 'ceo kadar', isecak: 1, uvecanje: 1, filter: 'none' },
    { naziv: 'sredina 2×', isecak: 0.75, uvecanje: 2, filter: 'none' },
    { naziv: 'ceo kadar, ublažen šum', isecak: 1, uvecanje: 1, filter: 'blur(1px)' },
    { naziv: 'sredina 2×, ublažen šum', isecak: 0.75, uvecanje: 2, filter: 'blur(1px)' }
  ];
  var radnoPlatno = null, radniCtx = null;

  /**
   * Pokušava da pročita QR iz kadra (video ili canvas) jednom strategijom.
   * @returns {object|null} rezultat jsQR-a ({data, location, …}) ili null
   */
  function procitajKadar(izvor, w, h, strategija) {
    if (!radnoPlatno) {
      radnoPlatno = document.createElement('canvas');
      radniCtx = radnoPlatno.getContext('2d', { willReadFrequently: true });
    }
    var sx = 0, sy = 0, sw = w, sh = h;
    if (strategija.isecak < 1) {
      var a = Math.round(Math.min(w, h) * strategija.isecak);
      sx = Math.round((w - a) / 2); sy = Math.round((h - a) / 2); sw = sh = a;
    }
    var izW = sw * strategija.uvecanje, izH = sh * strategija.uvecanje;
    var k = Math.min(1, (strategija.isecak < 1 ? 1200 : MAKS_STRANICA) / Math.max(izW, izH));
    izW = Math.round(izW * k); izH = Math.round(izH * k);
    if (radnoPlatno.width !== izW) radnoPlatno.width = izW;
    if (radnoPlatno.height !== izH) radnoPlatno.height = izH;
    radniCtx.filter = strategija.filter;
    radniCtx.imageSmoothingEnabled = true;
    radniCtx.imageSmoothingQuality = 'high';
    radniCtx.drawImage(izvor, sx, sy, sw, sh, 0, 0, izW, izH);
    radniCtx.filter = 'none';
    var slika = radniCtx.getImageData(0, 0, izW, izH);
    var kod = root.jsQR(slika.data, izW, izH, { inversionAttempts: 'dontInvert' });
    return kod && kod.data ? kod : null;
  }

  function porukaGreske(e) {
    var ime = e && e.name;
    if (!root.isSecureContext) {
      return 'Kamera radi samo na zaštićenim (https://) stranicama. Ova stranica je ' + location.protocol + '//. Nalepite tekst QR koda ispod.';
    }
    if (ime === 'NotAllowedError' || ime === 'SecurityError') {
      return 'Pristup kameri je odbijen. Kliknite ikonicu kamere/katanca u adresnoj traci, dozvolite kameru za ovaj sajt i pokušajte ponovo.';
    }
    if (ime === 'NotFoundError' || ime === 'OverconstrainedError' || ime === 'DevicesNotFoundError') {
      return 'Nije pronađena kamera. Priključite web kameru ili povežite telefon kao kameru (vidi uputstvo), pa kliknite "Pokušaj ponovo".';
    }
    if (ime === 'NotReadableError' || ime === 'TrackStartError') {
      return 'Kamera je zauzeta (verovatno je koristi drugi program — Teams, Zoom, Viber…). Zatvorite ga i kliknite "Pokušaj ponovo".';
    }
    return 'Kamera nije dostupna (' + (ime || e) + ').';
  }

  /**
   * Otvara prozor za skeniranje.
   * @param {object} o
   *   o.naTekst(tekst) → {ok:boolean, poruka?:string}  — obrada pročitanog teksta; ok=true zatvara prozor
   *   o.naDijagnostiku()                               — (opciono) dugme "Snimak polja"
   */
  function otvori(o) {
    if (aktivan) aktivan.zatvori();
    var omot = NS.ui.napraviOmotac('aimcs-qr-kamera');
    var k = omot.koren;
    var div = document.createElement('div');
    div.innerHTML =
      '<style>' +
      '.video-okvir { position: relative; background: #0d1620; border-radius: 8px; overflow: hidden; aspect-ratio: 16/10; display: flex; align-items: center; justify-content: center; }' +
      'video { width: 100%; height: 100%; object-fit: cover; display: block; }' +
      '.nisan { position: absolute; width: 58%; aspect-ratio: 1; border: 3px solid rgba(255,255,255,.85); border-radius: 12px; box-shadow: 0 0 0 9999px rgba(0,0,0,.25); pointer-events: none; transition: border-color .15s; }' +
      '.nisan.nadjen { border-color: #4caf50; }' +
      '.status { margin: 10px 0; padding: 8px 10px; border-radius: 6px; background: #eef3f8; min-height: 20px; }' +
      '.status.greska { background: #fde7e7; color: #a31515; } .status.ok { background: #e3f6e8; color: #1b6b34; }' +
      '.prazno { color: #cfd8e3; padding: 20px; text-align: center; font-size: 14px; }' +
      'details { margin-top: 12px; } summary { cursor: pointer; color: #1f4e79; }' +
      '</style>' +
      '<div class="pozadina" data-akcija="pozadina"><div class="prozor" role="dialog" aria-modal="true" aria-label="Skeniranje QR koda">' +
      '<div class="zaglavlje"><h2>📷 Skeniranje QR koda — zdravstveno uverenje</h2><button class="x" data-akcija="zatvori" title="Zatvori (Esc)">×</button></div>' +
      '<div class="telo">' +
      '<div class="video-okvir"><video playsinline muted></video><div class="nisan"></div><div class="prazno">Pokrećem kameru…</div></div>' +
      '<div class="status">Prinesite QR kod sa uverenja kameri, u okvir.</div>' +
      '<div class="red"><label class="mali" for="kam">Kamera:</label><select id="kam"><option value="">(podrazumevana)</option></select>' +
      '<button class="dugme sporedno" data-akcija="ponovo">Pokušaj ponovo</button><span style="flex:1"></span>' +
      (o.naDijagnostiku ? '<button class="dugme sporedno" data-akcija="dijagnostika" title="Za podešavanje ekstenzije: spisak polja ove stranice, bez podataka">Snimak polja (za podešavanje)</button>' : '') +
      '</div>' +
      '<details><summary>Nema kamere? Nalepite tekst QR koda</summary>' +
      '<textarea rows="4" placeholder="ELEKTRONSKO UVERENJE, SN…; IZDALA=…; …"></textarea>' +
      '<div class="red" style="margin-top:6px"><button class="dugme" data-akcija="tekst">Popuni formu iz teksta</button></div></details>' +
      '<p class="mali">Slika sa kamere se obrađuje samo na ovom računaru i nigde se ne šalje. Forma se ne snima automatski.</p>' +
      '</div></div></div>';
    k.appendChild(div);

    var video = k.querySelector('video');
    var nisan = k.querySelector('.nisan');
    var prazno = k.querySelector('.prazno');
    var status = k.querySelector('.status');
    var izbor = k.querySelector('#kam');
    var stream = null, raf = 0, poslednjiTekst = '', zatvoren = false, brojac = 0, bezKoda = 0;

    function postaviStatus(tekst, tip) {
      status.textContent = tekst;
      status.className = 'status' + (tip ? ' ' + tip : '');
    }

    function zaustaviKameru() {
      clearTimeout(raf);
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null;
      video.srcObject = null;
    }

    function zatvori() {
      if (zatvoren) return;
      zatvoren = true;
      zaustaviKameru();
      document.removeEventListener('keydown', naTaster, true);
      omot.host.remove();
      aktivan = null;
    }

    function naTaster(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zatvori(); }
    }

    function obradi(tekst) {
      var r = o.naTekst(tekst) || {};
      if (r.ok) {
        NS.ui.bip();
        zatvori();
      } else {
        postaviStatus(r.poruka || 'QR kod nije prepoznat kao zdravstveno uverenje.', 'greska');
      }
      return r;
    }

    // Petlja na tajmeru (ne requestAnimationFrame): radi i kad browser ne iscrtava stranicu,
    // a jedno čitanje na INTERVAL_MS je dovoljno i štedi procesor.
    function korak() {
      if (zatvoren) return;
      raf = setTimeout(korak, INTERVAL_MS);
      if (video.readyState < 2 || !video.videoWidth) return;
      var strategija = STRATEGIJE[brojac++ % STRATEGIJE.length];
      var kod = procitajKadar(video, video.videoWidth, video.videoHeight, strategija);
      if (kod) {
        bezKoda = 0;
        nisan.classList.add('nadjen');
        if (kod.data !== poslednjiTekst) { // isti pogrešan kod ne prijavljujemo stalno
          poslednjiTekst = kod.data;
          obradi(kod.data);
        }
      } else if (++bezKoda > STRATEGIJE.length) {
        nisan.classList.remove('nadjen');
        // posle ~8 s bez uspeha: savet (najčešći uzrok je mali/mutan QR na slaboj laptop kameri)
        if (bezKoda === 70 && !poslednjiTekst) {
          postaviStatus('Ne uspevam da pročitam? Približite uverenje (QR da zauzme bar trećinu okvira), držite mirno, izbegnite odsjaj. ' +
            'Ako slika ostaje mutna, koristite telefon kao kameru (izbor iznad).');
        }
      }
    }

    function popuniListuKamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      navigator.mediaDevices.enumerateDevices().then(function (uredjaji) {
        var kamere = uredjaji.filter(function (d) { return d.kind === 'videoinput'; });
        var trenutna = stream && stream.getVideoTracks()[0] && stream.getVideoTracks()[0].getSettings().deviceId;
        izbor.innerHTML = '';
        kamere.forEach(function (d, i) {
          var op = document.createElement('option');
          op.value = d.deviceId;
          op.textContent = d.label || ('Kamera ' + (i + 1));
          if (d.deviceId === trenutna) op.selected = true;
          izbor.appendChild(op);
        });
        if (!kamere.length) izbor.innerHTML = '<option value="">(nema kamera)</option>';
      });
    }

    function pokreniKameru() {
      zaustaviKameru();
      poslednjiTekst = '';
      prazno.style.display = '';
      prazno.textContent = 'Pokrećem kameru…';
      if (!root.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        prazno.textContent = 'Kamera nije dostupna';
        postaviStatus(porukaGreske({ name: 'Insecure' }), 'greska');
        k.querySelector('details').open = true;
        return;
      }
      var sacuvana = null;
      try { sacuvana = localStorage.getItem(KLJUC_KAMERE); } catch (e) { /* nije bitno */ }
      var zahtev = sacuvana
        ? { deviceId: { exact: sacuvana } }
        : { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }; // više piksela = sitniji QR se čita
      navigator.mediaDevices.getUserMedia({ video: zahtev, audio: false })
        .catch(function (e) {
          // sačuvana kamera više ne postoji (npr. telefon nije povezan) → probaj bilo koju
          if (sacuvana && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
            try { localStorage.removeItem(KLJUC_KAMERE); } catch (x) { /* */ }
            return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          }
          throw e;
        })
        .then(function (s) {
          if (zatvoren) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
          stream = s;
          video.srcObject = s;
          return video.play().then(function () {
            prazno.style.display = 'none';
            postaviStatus('Prinesite QR kod sa uverenja kameri, u okvir.');
            popuniListuKamera();
            raf = setTimeout(korak, 0);
          });
        })
        .catch(function (e) {
          if (zatvoren) return;
          prazno.textContent = 'Kamera nije dostupna';
          postaviStatus(porukaGreske(e), 'greska');
          k.querySelector('details').open = true;
        });
    }

    izbor.addEventListener('change', function () {
      try {
        if (izbor.value) localStorage.setItem(KLJUC_KAMERE, izbor.value);
        else localStorage.removeItem(KLJUC_KAMERE);
      } catch (e) { /* */ }
      pokreniKameru();
    });

    k.addEventListener('click', function (e) {
      var akcija = e.target && e.target.getAttribute && e.target.getAttribute('data-akcija');
      if (akcija === 'zatvori' || (akcija === 'pozadina' && e.target === e.currentTarget.querySelector('.pozadina'))) zatvori();
      else if (akcija === 'ponovo') pokreniKameru();
      else if (akcija === 'dijagnostika') { zatvori(); o.naDijagnostiku(); }
      else if (akcija === 'tekst') {
        var t = k.querySelector('textarea').value;
        if (t.trim()) obradi(t);
      }
    });
    document.addEventListener('keydown', naTaster, true);

    pokreniKameru();
    aktivan = { zatvori: zatvori, obradi: obradi };
    return aktivan;
  }

  NS.kamera = {
    otvori: otvori,
    zatvori: function () { if (aktivan) aktivan.zatvori(); },
    STRATEGIJE: STRATEGIJE,
    procitajKadar: procitajKadar,
    porukaGreske: porukaGreske
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
