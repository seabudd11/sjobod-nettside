/*
 * dc-lite: kjører sidene fra designutkastet som vanlige nettsider.
 * Leser malen i <template id="dc-tpl">, fyller inn {{verdier}} fra sidens egen kode
 * (class Component extends DCLogic med renderVals()), og tegner siden med Preact.
 * Støtter: {{uttrykk}} i tekst og attributter, <sc-if value>, <sc-for list as>,
 * hendelser (onClick, onChange, onPlaying …), setState, componentDidMount/-WillUnmount.
 */
(function () {
  'use strict';
  var h = preact.h, render = preact.render;
  var HOLE = /\{\{\s*([\s\S]*?)\s*\}\}/g;
  var ONE = /^\s*\{\{\s*([\s\S]*?)\s*\}\}\s*$/;
  var cache = {};

  function compile(expr) {
    if (!cache[expr]) {
      try { cache[expr] = new Function('$s', 'with ($s) { return (' + expr + '); }'); }
      catch (e) { console.warn('dc-lite: kan ikke lese', expr); cache[expr] = function () { return undefined; }; }
    }
    return cache[expr];
  }
  function evalIn(expr, scope) {
    try { return compile(expr)(scope); } catch (e) { return undefined; }
  }
  function interp(str, scope) {
    var m = ONE.exec(str);
    if (m) return evalIn(m[1], scope);
    return str.replace(HOLE, function (_, ex) { var v = evalIn(ex, scope); return v == null ? '' : String(v); });
  }

  // Attributtnavn kommer i små bokstaver fra HTML-parseren; noen må tilbake til riktig form.
  var RENAME = { class: 'class', for: 'for', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', colspan: 'colSpan', rowspan: 'rowSpan', crossorigin: 'crossOrigin', srcset: 'srcset', inputmode: 'inputMode', autocomplete: 'autocomplete' };
  var BOOL = { disabled: 1, checked: 1, muted: 1, autoplay: 1, playsinline: 1, loop: 1, controls: 1, hidden: 1, selected: 1, required: 1, open: 1 };

  function buildProps(el, scope) {
    var props = {}, tag = el.localName, type = (el.getAttribute('type') || '').toLowerCase();
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i], name = a.name, v = a.value;
      if (name.indexOf('hint-') === 0) continue;
      var val = v.indexOf('{{') >= 0 ? interp(v, scope) : v;
      if (name.length > 2 && name[0] === 'o' && name[1] === 'n') {
        if (typeof val !== 'function') continue;
        var ev = name.slice(2).toLowerCase();
        // Som i React: onChange på tekstfelt reagerer for hvert tastetrykk
        if (ev === 'change' && (tag === 'textarea' || (tag === 'input' && type !== 'checkbox' && type !== 'radio'))) ev = 'input';
        props['on' + ev] = val;
        continue;
      }
      if (BOOL[name]) {
        var on = v.indexOf('{{') >= 0 ? !!val && val !== 'false' : true;
        if (name === 'muted') props.muted = on;
        else if (name === 'autoplay') props.autoplay = on;
        else if (name === 'playsinline') { if (on) props.playsinline = ''; }
        else props[name] = on;
        continue;
      }
      if (val === false || val == null) continue;
      props[RENAME[name] || name] = val;
    }
    if (tag === 'video' && props.muted) props.ref = function (node) { if (node) { node.muted = true; node.defaultMuted = true; } };
    return props;
  }

  function kids(nodes, scope) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var r = node(nodes[i], scope);
      if (r == null) continue;
      if (Array.isArray(r)) Array.prototype.push.apply(out, r); else out.push(r);
    }
    return out;
  }

  function node(n, scope) {
    if (n.nodeType === 3) {
      var t = n.nodeValue;
      return t.indexOf('{{') >= 0 ? String(interp(t, scope) == null ? '' : interp(t, scope)) : t;
    }
    if (n.nodeType !== 1) return null;
    var tag = n.localName;
    if (tag === 'helmet') return null;
    if (tag === 'sc-if') {
      var cond = interp(n.getAttribute('value') || '', scope);
      // Alltid ett «felt» i lista, så elementene etter ikke tegnes på nytt når betingelsen skifter
      return h(preact.Fragment, null, cond ? kids(n.childNodes, scope) : null);
    }
    if (tag === 'sc-for') {
      var list = interp(n.getAttribute('list') || '', scope) || [];
      var as = n.getAttribute('as') || 'item';
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var s = Object.create(scope); s[as] = list[i]; s[as + 'Index'] = i;
        Array.prototype.push.apply(out, kids(n.childNodes, s));
      }
      return h(preact.Fragment, null, out);
    }
    var content = tag === 'template' ? n.content.childNodes : n.childNodes;
    return h(tag, buildProps(n, scope), kids(content, scope));
  }

  // Grunnklassen sidene bygger på
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    this.state = Object.assign({}, this.state, p);
    if (this.__mounted) this.__schedule();
  };
  DCLogic.prototype.renderVals = function () { return {}; };
  window.DCLogic = DCLogic;

  window.DCLite = {
    mount: function (Comp, propsSpec) {
      var props = {};
      Object.keys(propsSpec || {}).forEach(function (k) {
        if (k[0] !== '$' && propsSpec[k] && 'default' in propsSpec[k]) props[k] = propsSpec[k].default;
      });
      var tpl = document.getElementById('dc-tpl').content;
      var root = tpl.querySelector('x-dc') || tpl;
      var app = document.getElementById('app');
      var inst = new Comp(props);
      var queued = false;
      function draw() {
        queued = false;
        var vals = inst.renderVals() || {};
        render(h(preact.Fragment, null, kids(root.childNodes, vals)), app);
      }
      inst.__schedule = function () { if (!queued) { queued = true; Promise.resolve().then(draw); } };
      draw();
      inst.__mounted = true;
      if (inst.componentDidMount) inst.componentDidMount();
      window.addEventListener('pagehide', function () { if (inst.componentWillUnmount) inst.componentWillUnmount(); });
      // Hopp til #anker etter første tegning (siden finnes ikke før den er tegnet)
      if (location.hash) {
        setTimeout(function () { var el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) el.scrollIntoView(); }, 50);
      }
    }
  };
})();
