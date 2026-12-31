'use strict';
/* v6 · print.js: what the printer gets while an entry's page is open.
   The page itself is a window that scrolls, and a printer only takes the part in sight.
   So just before printing, the words of that page (data.js, content.js) and the photos
   it has already loaded are written into the record as plain HTML (.record-one, me.css),
   which prints alone, and they leave it again afterward. With no page open the whole
   record prints (v6.css); his own page does the same for itself (me.js, print()). */
(function () {
  const V6 = window.V6 = window.V6 || {}, doc = document;
  let one = null;
  const h = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
  /** a run of text as content.js writes it: 'text' with *titles*, { b }, { a, t }, or a list of these */
  function runs(el, r) {
    if (r === undefined || r === null) return el;
    if (Array.isArray(r)) r.forEach(x => runs(el, x));
    else if (typeof r === 'string') r.split(/\*([^*]+)\*/).forEach((t, k) => { if (t) el.append(k % 2 ? h('i', null, t) : t); });
    else if (r.b) el.appendChild(runs(h('b'), r.b));
    else if (r.a) { const a = runs(h('a'), r.t); a.href = r.a; el.appendChild(a); }
    return el;
  }
  const list = v => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);
  function page(e, c) {
    const box = h('article', 'record-one'), add = (tag, r, cls) => { box.appendChild(runs(h(tag, cls), r)); }, tp = V6.data.topic(e.d);
    add('h2', e.t);
    add('p', [tp ? tp.name + '. ' : '', e.when, c.where ? '. ' + c.where : ''].join(''), 'record-when');
    if (c.paper) add('p', c.paper, 'record-paper');
    if (c.lede) add('p', c.lede);
    if (e.note && (!c.lede || c.short)) add('p', e.noteRich || e.note);
    if (c.note) add('p', c.note);
    const pics = h('div', 'record-photos');
    for (const ph of c.photos || []) for (const q of ph.pair || [ph]) {
      const im = [...doc.querySelectorAll('#card img')].find(i => i.naturalWidth && i.getAttribute('src') === q.src);
      if (!im) continue;
      const f = h('figure', q.w > q.h * 1.25 ? 'wide' : null), n = h('img');   // a figure or a screenshot: larger, two in a row
      n.src = im.currentSrc || im.src; n.alt = q.alt || ''; n.width = q.w; n.height = q.h;
      f.append(n, h('figcaption', null, ph.pair && q !== ph.pair[0] ? '' : ph.caption || '')); pics.appendChild(f);
    }
    if (pics.childNodes.length) box.appendChild(pics);
    for (const s of c.sections || []) {
      if (s.h) add('h3', s.h);
      if (s.when || s.sub) add('p', [s.when, s.sub].filter(Boolean).join('. '), 'record-when');
      for (const b of s.p || []) {
        if (b && b.ul) { const ul = h('ul'); b.ul.forEach(x => ul.appendChild(runs(h('li'), x))); box.appendChild(ul); }
        else if (b && b.timeline) {
          const dl = h('dl', 'record-events');
          for (const x of b.timeline) {
            const dd = h('dd');
            dd.appendChild(runs(h('p', 'record-ev'), x.t));
            if (x.sub) dd.appendChild(runs(h('p', 'record-when'), x.sub));
            list(x.p).forEach(p => dd.appendChild(runs(h('p'), p)));
            const row = h('div'); row.append(h('dt', null, x.when), dd); dl.appendChild(row);
          }
          box.appendChild(dl);
        } else add('p', b);
      }
    }
    if (c.facts && c.facts.length) {
      const dl = h('dl', 'record-events');
      for (const f of c.facts) { const row = h('div'); row.append(h('dt', null, f[0]), runs(h('dd'), f[1])); dl.appendChild(row); }
      box.appendChild(dl);
    }
    for (const g of c.tables || []) {
      if (g.h) add('h3', g.h);
      list(g.p).forEach(p => add('p', p));
      for (const t of g.items) {
        const tb = h('table'); tb.appendChild(h('caption', null, t.caption));
        if (t.head) { const tr = h('tr'); t.head.forEach(x => tr.appendChild(h('th', null, x))); tb.appendChild(h('thead')).appendChild(tr); }
        const bd = tb.appendChild(h('tbody'));
        for (const r of t.rows) { const tr = h('tr'); r.forEach((x, k) => tr.appendChild(h(k ? 'td' : 'th', null, x))); bd.appendChild(tr); }
        box.appendChild(tb);
      }
      list(g.after).forEach(p => add('p', p));
    }
    if (c.links && c.links.length) { add('h3', 'Links'); const ul = h('ul'); c.links.forEach(l => { const to = l.href.replace(/^https?:\/\/(www\.)?|\/$/g, ''); ul.appendChild(runs(h('li'), [l.t === to ? '' : l.t + ': ', { a: l.href, t: to }])); }); box.appendChild(ul); }
    if (c.refs) { add('h3', 'References'); list(c.refs.p).forEach(p => add('p', p)); const ol = h('ol'); c.refs.list.forEach(r => ol.appendChild(runs(h('li'), r))); box.appendChild(ol); }
    return box;
  }
  function before() {
    after();
    const s = V6.state, rec = doc.getElementById('record'), e = s && s.entry !== null && !s.me && V6.data ? V6.data.entries[s.entry] : null;
    if (!rec || !e) return;                              // no page, or the sound credits, which the record has
    try { one = page(e, (V6.content && V6.content[e.slug]) || {}); rec.appendChild(one); } catch (err) { one = null; console.error(err); }
  }
  function after() { if (one) { one.remove(); one = null; } }
  addEventListener('beforeprint', before);
  addEventListener('afterprint', after);
})();
