(function () {
  'use strict';
  var B = window.BESTILL;
  var LOC = { no: 'nb-NO', de: 'de-DE', en: 'en-GB' };

  // ---------- startverdier ----------
  var params = new URLSearchParams(location.search);
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var lang = params.get('lang');
  if (['no', 'de', 'en'].indexOf(lang) < 0) lang = store('bv-lang');
  if (['no', 'de', 'en'].indexOf(lang) < 0) {
    var nav = (navigator.language || '').toLowerCase();
    lang = /^(nb|nn|no)/.test(nav) ? 'no' : (nav.indexOf('en') === 0 ? 'en' : 'de');
  }
  var place = params.get('sted');
  if (!B.PLACES[place]) place = store('bv-sted');
  if (!B.PLACES[place]) place = 'hag';

  var state = { q: {}, tried: false, busy: false };
  var $ = function (id) { return document.getElementById(id); };

  // ---------- hjelpere ----------
  function fmt(n, l) {
    var s = Math.round(n).toLocaleString(LOC[l]);
    if (l === 'no') return s + '\u00a0kr';
    if (l === 'de') return s + '\u00a0NOK';
    return 'NOK\u00a0' + s;
  }
  function fmtEur(n, l) {
    var s = Math.round(n).toLocaleString(LOC[l]);
    return l === 'en' ? '€' + s : s + '\u00a0€';
  }
  function fmtDate(d) {
    try { return new Date(d + 'T12:00:00').toLocaleDateString(LOC[lang], { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; }
  }
  function nights() {
    var a = $('arr').value, d = $('dep').value;
    if (!a || !d) return 0;
    var n = Math.round((new Date(d + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
    return n > 0 ? n : 0;
  }
  function q(id) { var k = place + ':' + id; return state.q[k] || (state.q[k] = {}); }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }

  // ---------- utregning ----------
  function compute() {
    var t = B.UI[lang], P = B.PLACES[place], n = nights(), def = Math.max(n, 1);
    var lines = [], total = 0, eur = 0;
    P.items.forEach(function (it) {
      var s = q(it.id), units = s.u || 0, days = s.d || def, label = B.NAMES[it.id][lang], amount = 0;
      if (it.eur) { if (units) { lines.push({ label: label, amount: fmtEur(it.eur, lang) }); eur += it.eur; } return; }
      if (it.kwh) { var k = parseInt(s.k, 10) || 0; if (k > 0) { amount = k * it.price; label += ' · ' + k + ' kWh'; } }
      else if (units && it.perDay) { amount = units * days * it.price; label += ' · ' + (it.max > 1 ? units + ' × ' : '') + days + ' ' + (days === 1 ? t.day1 : t.dayN); }
      else if (units) { amount = units * it.price; if (it.max > 1) label += ' · ' + units + ' ×'; }
      if (amount > 0) { lines.push({ label: label, amount: fmt(amount, lang) }); total += amount; }
    });
    return { lines: lines, total: total, eur: eur, nokCount: lines.length - (eur ? 1 : 0) };
  }

  function errors(c) {
    var t = B.UI[lang], out = [];
    if (!nights()) out.push(t.errDates);
    if (!c.lines.length) out.push(t.errItems);
    if (!$('name').value.trim()) out.push(t.errName);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('email').value.trim())) out.push(t.errEmail);
    return out;
  }

  // ---------- visning ----------
  function renderSummary() {
    var t = B.UI[lang], c = compute(), box = $('summary');
    box.innerHTML = '';
    if (!c.lines.length) {
      box.appendChild(el('p', { class: 'empty', text: t.empty }));
    } else {
      c.lines.forEach(function (l) { box.appendChild(el('div', { class: 'sum-row' }, [el('span', { text: l.label }), el('span', { text: l.amount })])); });
      var tot = (c.total ? fmt(c.total, lang) : '') + (c.eur ? (c.total ? ' + ' : '') + fmtEur(c.eur, lang) : '');
      box.appendChild(el('div', { class: 'sum-total' }, [el('span', { text: t.total }), el('span', { text: tot })]));
      if (c.eur && c.nokCount) box.appendChild(el('p', { class: 'note', text: t.depositAfter }));
    }
    var errs = state.tried ? errors(c) : [];
    var ul = $('errors');
    ul.innerHTML = '';
    errs.forEach(function (e) { ul.appendChild(el('li', { text: e })); });
    ul.hidden = !errs.length;

    var n = nights(), np = $('nights');
    np.hidden = !n;
    if (n) np.textContent = n + ' ' + (n === 1 ? t.night : t.nights) + ' · ' + fmtDate($('arr').value) + ' – ' + fmtDate($('dep').value);
  }

  function stepper(label, value, min, max, onChange, labels) {
    return el('div', { class: 'step' }, [
      el('span', { text: label }),
      el('button', { type: 'button', 'aria-label': labels[0], disabled: value <= min, onclick: function () { onChange(value - 1); } , text: '−' }),
      el('output', { 'aria-live': 'polite', text: String(value) }),
      el('button', { type: 'button', 'aria-label': labels[1], disabled: value >= max, onclick: function () { onChange(value + 1); }, text: '+' })
    ]);
  }

  function renderItems() {
    var t = B.UI[lang], P = B.PLACES[place], box = $('items'), def = Math.max(nights(), 1);
    var focusId = document.activeElement && document.activeElement.getAttribute('data-focus');
    box.innerHTML = '';
    P.items.forEach(function (it) {
      var s = q(it.id), units = s.u || 0, days = s.d || def, nm = B.NAMES[it.id][lang];
      var price = it.eur ? fmtEur(it.eur, lang) + ' · ' + B.UNITS[it.unit][lang] : fmt(it.price, lang) + ' ' + B.UNITS[it.unit][lang];
      var kids = [el('div', { class: 'item-head' }, [el('b', { text: nm }), el('span', { text: price })])];
      if (it.kwh) {
        var inp = el('input', { type: 'number', inputmode: 'numeric', min: '0', step: '1', 'aria-label': nm + ' (kWh)', value: s.k || '', oninput: function (e) { s.k = e.target.value.replace(/[^0-9]/g, ''); renderSummary(); } });
        kids.push(el('label', { class: 'kwh' }, [inp, el('span', { text: 'kWh' })]));
        kids.push(el('p', { class: 'note', text: t.powerNote }));
      } else {
        var steps = el('div', { class: 'steps' });
        var u = stepper(t.qty, units, 0, it.max, function (v) { s.u = v; renderItems(); renderSummary(); }, [t.minus + ': ' + nm, t.plus + ': ' + nm]);
        u.querySelectorAll('button')[0].setAttribute('data-focus', it.id + ':u-');
        u.querySelectorAll('button')[1].setAttribute('data-focus', it.id + ':u+');
        steps.appendChild(u);
        if (it.perDay && units) {
          var d = stepper(t.days, days, 1, 99, function (v) { s.d = v; renderItems(); renderSummary(); }, [t.fewerDays + ': ' + nm, t.moreDays + ': ' + nm]);
          d.querySelectorAll('button')[0].setAttribute('data-focus', it.id + ':d-');
          d.querySelectorAll('button')[1].setAttribute('data-focus', it.id + ':d+');
          steps.appendChild(d);
        }
        kids.push(steps);
        if (it.note && (units || it.noteAlways)) kids.push(el('p', { class: 'note', text: it.note[lang] }));
        if (units) kids.push(el('span', { class: 'line', text: it.eur ? fmtEur(it.eur, lang) : fmt(units * (it.perDay ? days : 1) * it.price, lang) }));
      }
      box.appendChild(el('div', { class: 'item' }, kids));
    });
    if (focusId) {
      var f = box.querySelector('[data-focus="' + focusId + '"]');
      if (f && !f.disabled) f.focus();
    }
  }

  function renderStatic() {
    var t = B.UI[lang];
    document.documentElement.lang = lang === 'no' ? 'nb' : lang;
    document.title = t.title + ' – Hagerstrand & Kvalheim Sjøbod';
    document.querySelectorAll('[data-t]').forEach(function (n) { n.textContent = t[n.getAttribute('data-t')]; });
    $('back').href = B.PLACES[place].back;

    var langs = $('langs');
    langs.innerHTML = '';
    [['de', 'DE'], ['no', 'NO'], ['en', 'EN']].forEach(function (p) {
      langs.appendChild(el('button', { type: 'button', 'aria-pressed': String(p[0] === lang), text: p[1], onclick: function () { lang = p[0]; store('bv-lang', lang); renderAll(); } }));
    });

    var places = $('places');
    places.innerHTML = '';
    Object.keys(B.PLACES).forEach(function (id) {
      var P = B.PLACES[id];
      places.appendChild(el('button', { type: 'button', role: 'radio', class: 'place', 'aria-checked': String(id === place), onclick: function () { place = id; store('bv-sted', id); renderAll(); } }, [el('b', { text: P.name }), el('small', { text: P.where })]));
    });
  }

  function renderAll() { renderStatic(); renderItems(); renderSummary(); }

  // ---------- betaling ----------
  function payload(kind) {
    var items = {};
    B.PLACES[place].items.forEach(function (it) { if (!it.eur) items[it.id] = q(it.id); });
    return {
      kind: kind, place: place, lang: lang,
      arr: $('arr').value, dep: $('dep').value,
      bookingName: $('bookingName').value, name: $('name').value, email: $('email').value,
      phone: $('phone').value, message: $('message').value,
      items: items, deposit: !!q('deposit').u
    };
  }

  function pay() {
    var c = compute();
    state.tried = true;
    if (errors(c).length) { renderSummary(); $('errors').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    var body = payload(c.nokCount ? 'order' : 'deposit');
    // Tas vare på til takkesiden, så depositumet kan betales i neste steg
    try { sessionStorage.setItem('bv-order', JSON.stringify(body)); } catch (e) {}
    var btn = $('pay');
    btn.disabled = true; btn.textContent = B.UI[lang].paying;
    fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.url) throw new Error(j.error || 'server'); return j; }); })
      .then(function (j) { location.href = j.url; })
      .catch(function () {
        btn.disabled = false; btn.textContent = B.UI[lang].pay;
        var ul = $('errors'); ul.innerHTML = ''; ul.appendChild(el('li', { text: B.UI[lang].errServer })); ul.hidden = false;
      });
  }

  // ---------- oppstart ----------
  ['arr', 'dep'].forEach(function (id) { $(id).addEventListener('change', function () { renderItems(); renderSummary(); }); });
  ['name', 'email'].forEach(function (id) { $(id).addEventListener('input', function () { if (state.tried) renderSummary(); }); });
  $('pay').addEventListener('click', pay);
  // Bevar det gjesten fylte inn hvis hen kommer tilbake fra betalingssiden
  try {
    var saved = JSON.parse(sessionStorage.getItem('bv-order') || 'null');
    if (saved && saved.place === place) {
      ['arr', 'dep', 'bookingName', 'name', 'email', 'phone', 'message'].forEach(function (k) { if (saved[k]) $(k).value = saved[k]; });
      Object.keys(saved.items || {}).forEach(function (id) { state.q[place + ':' + id] = saved.items[id]; });
      if (saved.deposit) state.q[place + ':deposit'] = { u: 1 };
    }
  } catch (e) {}
  // ?vare=boat osv.: velg den tingen på forhånd (1 stk)
  var vare = params.get('vare');
  if (vare && B.PLACES[place].items.some(function (it) { return it.id === vare && !it.kwh; })) {
    var k = place + ':' + vare;
    if (!state.q[k] || !state.q[k].u) state.q[k] = Object.assign({}, state.q[k], { u: 1 });
  }
  renderAll();
})();
