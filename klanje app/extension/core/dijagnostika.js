/*
 * AIMCS QR — "SNIMAK POLJA" (dijagnostika za podešavanje FIELD_MAP-a).
 *
 * Veterinar na PRAVOJ AIMCS stranici klikne "Snimak polja (za podešavanje)" → "Kopiraj" i pošalje tekst.
 * Tekst sadrži:
 *   - gotov FIELD_MAP blok sa selektorima polja (za nalepiti u extension/forms/<forma>.js),
 *   - spisak svih polja na stranici (tip, id, name, labela), dugmad i opcije padajućih listi.
 *
 * PRIVATNOST: snimak NE sadrži vrednosti upisane u polja (lične podatke), niti parametre iz adrese
 * (u PL/SQL aplikacijama tu ume da bude oznaka sesije). Samo strukturu stranice.
 */
(function (root) {
  'use strict';
  var NS = (root.AIMCS_QR = root.AIMCS_QR || {});

  function cssIdent(s) {
    return root.CSS && root.CSS.escape ? root.CSS.escape(s) : String(s).replace(/([^\w-])/g, '\\$1');
  }

  /** Najkraći jedinstven selektor za element: #id → [name] → tag[name][n] → putanja. */
  function selektorZa(el) {
    var dok = el.ownerDocument;
    if (el.id && dok.querySelectorAll('#' + cssIdent(el.id)).length === 1) return '#' + cssIdent(el.id);
    var tag = el.tagName.toLowerCase();
    if (el.name) {
      var poImenu = tag + '[name="' + el.name.replace(/"/g, '\\"') + '"]';
      var svi = dok.querySelectorAll(poImenu);
      if (svi.length === 1) return '[name="' + el.name.replace(/"/g, '\\"') + '"]';
      if (el.type === 'radio') return poImenu; // radio grupa — dovoljno je ime
    }
    var delovi = [];
    for (var e = el; e && e.nodeType === 1 && e !== dok.body; e = e.parentElement) {
      var i = 1, s = e;
      while ((s = s.previousElementSibling)) if (s.tagName === e.tagName) i++;
      delovi.unshift(e.tagName.toLowerCase() + ':nth-of-type(' + i + ')');
      if (e.id) { delovi[0] = '#' + cssIdent(e.id); break; }
    }
    return delovi.join(' > ');
  }

  /** Najverovatniji tekst labele za kontrolu (obrnuto od pronadjiPoLabeli). */
  function labelaZa(el) {
    var t = '';
    if (el.labels && el.labels.length) t = el.labels[0].textContent;
    if (!t) t = el.getAttribute('aria-label') || '';
    if (!t) {
      var celija = el.closest('td, th');
      var pret = celija && celija.previousElementSibling;
      if (pret) t = pret.textContent;
    }
    if (!t) t = el.getAttribute('placeholder') || el.getAttribute('title') || '';
    if (!t) {
      for (var s = el.previousSibling; s && !t; s = s.previousSibling) {
        if (s.nodeType === 3 || (s.nodeType === 1 && !s.matches(NS.filler.KONTROLE))) t = s.textContent;
      }
    }
    return String(t).replace(/\s+/g, ' ').trim().slice(0, 60);
  }

  function kolona(s, n) {
    s = String(s == null ? '' : s);
    return s.length >= n ? s.slice(0, n - 1) + ' ' : s + new Array(n - s.length + 1).join(' ');
  }

  /** Pravi tekst snimka. */
  function napraviSnimak() {
    var linije = [];
    var forma = NS.forme.prepoznaj(document);
    var sada = new Date();
    linije.push('AIMCS QR — SNIMAK POLJA STRANICE (bez upisanih podataka)');
    linije.push('Stranica:  ' + location.origin + location.pathname);
    linije.push('Naslov:    ' + document.title);
    linije.push('Vreme:     ' + NS.util.formatDatum(sada) + ' ' + sada.toTimeString().slice(0, 5));
    linije.push('Okvir:     ' + (root.top === root ? 'glavna stranica' : 'unutrašnji okvir (frame/iframe)') + ', okvira na stranici: ' + root.frames.length);
    linije.push('Kamera:    ' + (root.isSecureContext
      ? 'moguća (' + (location.protocol === 'https:' ? 'https' : 'lokalna stranica') + ')'
      : 'NIJE moguća — stranica je ' + location.protocol + '// (kamera traži https); radi samo lepljenje teksta'));
    linije.push('Forma:     ' + (forma ? forma.id + ' (' + forma.naziv + ')' : 'NIJE PREPOZNATA'));
    linije.push('SNIMI:     ' + (NS.ui.nadjiSnimi(document) ? 'pronađeno' : 'NIJE pronađeno'));
    linije.push('');

    // Predlog FIELD_MAP-a za prepoznatu formu (ili sve registrovane, ako nijedna nije prepoznata)
    var forme = forma ? [forma] : NS.forme.sve();
    forme.forEach(function (f) {
      linije.push('---------- PREDLOG ZA extension/forms/' + f.id + '.js ----------');
      linije.push('  var FIELD_MAP = {');
      var kljucevi = Object.keys(f.FIELD_MAP);
      kljucevi.forEach(function (kljuc, i) {
        var unos = f.FIELD_MAP[kljuc];
        var nadjeno = NS.filler.pronadjiPolje({ labela: unos.labela, selektor: unos.selektor }, document);
        var sel = nadjeno.el ? selektorZa(nadjeno.el) : null;
        var lab = [].concat(unos.labela)[0];
        linije.push('    ' + kljuc + ': { labela: ' + JSON.stringify(lab) + ', selektor: ' + (sel ? JSON.stringify(sel) : 'null /* NIJE PRONAĐENO */') + ' }' +
          (i < kljucevi.length - 1 ? ',' : '') + (nadjeno.el && nadjeno.el.tagName === 'SELECT' ? '  // padajuća lista' : ''));
      });
      linije.push('  };');
      var rucna = f.RUCNA_POLJA || {};
      if (Object.keys(rucna).length) {
        linije.push('  // Ručna polja (nisu iz QR koda):');
        Object.keys(rucna).forEach(function (kljuc) {
          var n = NS.filler.pronadjiPolje({ labela: rucna[kljuc].labela }, document);
          linije.push('  //   ' + kolona(kljuc, 14) + (n.el ? selektorZa(n.el) + '  (' + (n.el.type || n.el.tagName.toLowerCase()) + ')' : 'NIJE PRONAĐENO'));
        });
      }
      linije.push('');
    });

    // Sva polja
    var kontrole = Array.prototype.filter.call(document.querySelectorAll('input, select, textarea'), function (el) {
      return !el.closest('[' + NS.ui.UI_ATRIBUT + ']');
    });
    linije.push('---------- SVA POLJA NA STRANICI (' + kontrole.length + ') ----------');
    linije.push(kolona('#', 4) + kolona('tip', 11) + kolona('id', 24) + kolona('name', 24) + kolona('labela', 40) + 'napomena');
    kontrole.forEach(function (el, i) {
      var tip = el.tagName === 'INPUT' ? (el.type || 'text') : el.tagName.toLowerCase();
      var nap = [];
      if (el.readOnly) nap.push('readonly');
      if (el.disabled) nap.push('disabled');
      if (el.maxLength > 0) nap.push('maxlength=' + el.maxLength);
      if (el.getAttribute('onchange')) nap.push('onchange');
      if (el.getAttribute('onblur')) nap.push('onblur');
      if (tip === 'hidden') nap.push('skriveno');
      var lab = tip === 'hidden' ? '' : labelaZa(el);
      if (tip === 'button' || tip === 'submit' || tip === 'reset') lab = '[dugme] ' + (el.value || '');
      if (tip === 'radio' || tip === 'checkbox') nap.push('value=' + el.value); // vrednost opcije, ne podatak
      linije.push(kolona(i + 1, 4) + kolona(tip, 11) + kolona(el.id, 24) + kolona(el.name, 24) + kolona(lab, 40) + nap.join(', '));
      if (el.tagName === 'SELECT') {
        var opcije = Array.prototype.slice.call(el.options, 0, 15).map(function (op) { return op.value + '=' + op.text.trim(); });
        linije.push('      opcije: ' + opcije.join(' | ') + (el.options.length > 15 ? ' | … (ukupno ' + el.options.length + ')' : ''));
      }
    });

    // Dugmad i linkovi-dugmad
    var dugmad = Array.prototype.filter.call(document.querySelectorAll('button, a[href^="javascript"], a[onclick]'), function (el) {
      return !el.closest('[' + NS.ui.UI_ATRIBUT + ']');
    });
    if (dugmad.length) {
      linije.push('');
      linije.push('---------- DUGMAD (' + dugmad.length + ') ----------');
      dugmad.slice(0, 40).forEach(function (el) {
        linije.push('  ' + el.tagName.toLowerCase() + (el.id ? ' #' + el.id : '') + (el.name ? ' name=' + el.name : '') + '  "' + el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) + '"');
      });
    }

    var obrasci = document.forms;
    if (obrasci.length) {
      linije.push('');
      linije.push('---------- FORME (' + obrasci.length + ') ----------');
      Array.prototype.forEach.call(obrasci, function (f) {
        var akcija = (f.getAttribute('action') || '').split('?')[0];
        linije.push('  form' + (f.name ? ' name=' + f.name : '') + (f.id ? ' #' + f.id : '') + '  action=' + akcija + '  method=' + (f.method || 'get'));
      });
    }
    return linije.join('\n');
  }

  function kopiraj(tekst, polje) {
    if (navigator.clipboard && root.isSecureContext) {
      return navigator.clipboard.writeText(tekst).then(function () { return true; }, function () { return staroKopiranje(polje); });
    }
    return Promise.resolve(staroKopiranje(polje));
  }

  function staroKopiranje(polje) {
    try { polje.focus(); polje.select(); return document.execCommand('copy'); } catch (e) { return false; }
  }

  /** Prikazuje prozor sa snimkom i dugmetom "Kopiraj". */
  function prikazi() {
    var tekst = napraviSnimak();
    var omot = NS.ui.napraviOmotac('aimcs-qr-dijagnostika');
    var div = document.createElement('div');
    div.innerHTML =
      '<div class="pozadina"><div class="prozor" style="width:min(980px,96vw)" role="dialog" aria-label="Snimak polja">' +
      '<div class="zaglavlje"><h2>Snimak polja stranice — za podešavanje ekstenzije</h2><button class="x" data-akcija="zatvori">×</button></div>' +
      '<div class="telo"><p class="mali">Kliknite <b>Kopiraj</b> i pošaljite tekst (e-mail, Viber…) osobi koja održava ekstenziju. ' +
      'Snimak sadrži samo nazive i oznake polja — <b>ne sadrži podatke upisane u formu</b>.</p>' +
      '<textarea rows="22" readonly wrap="off"></textarea>' +
      '<div class="red" style="margin-top:8px"><button class="dugme" data-akcija="kopiraj">Kopiraj</button>' +
      '<span class="mali" data-poruka></span><span style="flex:1"></span><button class="dugme sporedno" data-akcija="zatvori">Zatvori</button></div>' +
      '</div></div></div>';
    omot.koren.appendChild(div);
    var polje = omot.koren.querySelector('textarea');
    polje.value = tekst;
    omot.koren.addEventListener('click', function (e) {
      var a = e.target && e.target.getAttribute && e.target.getAttribute('data-akcija');
      if (a === 'zatvori') omot.host.remove();
      if (a === 'kopiraj') {
        kopiraj(tekst, polje).then(function (uspeh) {
          omot.koren.querySelector('[data-poruka]').textContent = uspeh ? '✔ Kopirano.' : 'Označite tekst i pritisnite Ctrl+C.';
        });
      }
    });
    return tekst;
  }

  NS.dijagnostika = { napraviSnimak: napraviSnimak, prikazi: prikazi, selektorZa: selektorZa, labelaZa: labelaZa };
})(typeof globalThis !== 'undefined' ? globalThis : this);
