'use strict';
/* v6 · dive-game.js: the prompts under the ice: seven of ten, 25 seconds each. One answer to each,
   and the rarer it is, the deeper it takes us.

   The first half is pure and runs in node as well (tools/v6-answers.mjs checks the lists with it):
     V6.dive.game.match(prompt, text) -> { name, p, tier, how } | { reply: id } | { empty: true } | null
     V6.dive.game.maybe(prompt, text) -> [] | [{ name, p, tier }] | two of them: what somebody may have meant whom match() did not take
     V6.dive.game.tier(p) -> 0..5     V6.dive.game.deeper(m, p) -> meters     V6.dive.game.draw() -> seven prompts
     V6.dive.game.list(prompt) -> [{ name, tier, p, keys }]     V6.dive.game.gems(prompt) -> [[name, line]], its One in a Krillion
     V6.dive.game.order = ['sea', ...]   the prompts of the next dive, in this order (for tests; used once)

   THE DRAW. The three prompts a dive goes without come up in the next one. The rest are drawn at random,
   all seven stand in random order, and a dive never starts with the prompt the last one started with
   (V6.dive.game keeps both in this browser: 'v6.dive.last').

   THE LISTS are in dive-answers.js, and an answer's tier is written there: six of them, P Plankton,
   T Too Clever, S Schooler, R Rare, D Deep Cut, K One in a Krillion. What an answer of a tier is worth, its
   name and the line about it are in dive.js (words.game.tiers); the tiers' order there is the order of the
   ladder and of the letters. TIERS below pairs the two.

   THE MATCHING is forgiving, since most people type fast and some of these names are hard to spell. In this
   order, and the first that fits is taken:
     as it is     capitals, accents, marks, spaces and an article in front do not count
     a form       the other number of its last word, the words around a name (planet Mars, the Welsh language),
                  a person by the first name and the last
     a slip       the names near it, each at a cost (cost()): letters swapped, doubled, left out, the key beside
                  the right one, a vowel for a vowel, letters that sound alike; the whole name by ear is cheaper still.
                  How much a name forgives grows with its length (sure()), and the nearest one must be clearly nearer
                  than the next. A rare one forgives a single easy slip and no more (EASY): Gary Bettman runs the league,
                  and Gary Bergman played in it
     a question   what is near, but not that near, or near to two: "Did you mean Vomer?" It is asked, never taken. What is
                  too far to be a slip at all is not even asked about (far())
   A real word that is no answer is never bent into one (known(), WORDS at the end of this file): globe is asked
   about, and does not become Glove by itself.

   The second half is the window: a prompt, what the answer was worth, the end, and all the answers. It is HTML in the
   shell's frame, in the box dive-scene.js gives it. An answer goes down a line as a weight, a step of the ladder for each
   tier, and when it stops the submarine follows. Behind the words there is water too (water()): bubbles, drops, and
   something that belongs to the tier. With motion off everything is there at once. Looks: assets/css/dive.css.
   Words: dive.js. Bubbles, krill, tank, weight, portholes and the pictures of the ten prompts (FACES, for a phone) are drawn
   here, in font pixels.
   Where it stands: rooms() names the places, best first, and place() tries them, closer and closer (is-tight and on), until it is
   whole somewhere. The seconds, the field and its keys are in view in every one: with no room for the tank the air is beside the
   prompt's number (tube()), and where a phone's keyboard leaves nothing else the window takes the header's room too (is-over).

   V6.dive.game(gapi) -> { show, hide, layout, frame, esc, key }: dive-scene.js calls it. gapi:
     layer, words, lo, play(sound), sink(m, done) -> seconds, hurry() the sink ends within half a second, at() m, busy(),
     look(on), again(done), face(k), free() the water beside him, puff(x, y, r) a bubble at a place of the frame,
     lurch(k) the submarine shakes, swarm() krill, a great many, go by */
(function () {
  const V6 = window.V6 = window.V6 || {};
  if (!V6.dive) return;
  const N = V6.dive;

  /* ============================================================ the pure part */
  const LETTER = { 'ß': 'ss', 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ı': 'i', 'ŋ': 'ng', 'ħ': 'h', 'ə': 'e' };
  const LONG = 120;                                             // more than this is not a name
  /** small letters, no accents, no apostrophes, every other mark a space, and no article in front */
  function fold(text) {
    const low = String(text === undefined || text === null ? '' : text).slice(0, LONG * 2).toLowerCase();
    if (/^[a-z0-9]+(?: [a-z0-9]+)*$/.test(low)) return low.replace(/^(?:the|an|a) (?=.)/, '');      // most of the lists: nothing to do
    return low.normalize('NFD').replace(/\p{M}+/gu, '')
      .replace(/[ßøæœłđðþıŋħə]/g, c => LETTER[c]).replace(/['’‘`´ʻʼʹ′\u01c0-\u01c3]/g, '').replace(/\+\+/g, ' plus plus').replace(/#/g, ' sharp')      // C++ and C# are not C
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(?:the|an|a) (?=.)/, '');
  }
  const tight = s => s.replace(/ /g, '');
  /** the other number of its last word: one more s, one less, and the usual turns; a cell and the sea have Latin ones too */
  function forms(s, latin) {
    const i = s.lastIndexOf(' ') + 1, a = s.slice(0, i), w = s.slice(i), out = [], add = v => { if (v.length > 1 && v !== w) out.push(a + v); };
    if (w.length < 2) return out;
    if (/ies$/.test(w)) add(w.slice(0, -3) + 'y');
    if (/ves$/.test(w)) { add(w.slice(0, -3) + 'f'); add(w.slice(0, -3) + 'fe'); }
    if (/es$/.test(w)) add(w.slice(0, -2));
    if (/[^s]s$/.test(w)) add(w.slice(0, -1));
    if (/[^aeiou]y$/.test(w)) add(w.slice(0, -1) + 'ies');
    if (/(?:s|x|z|ch|sh)$/.test(w)) add(w + 'es');
    if (/fe?$/.test(w)) add(w.replace(/fe?$/, 'ves'));
    add(w + 's');
    if (latin) for (const [one, many] of [['us', 'i'], ['um', 'a'], ['on', 'a'], ['a', 'ae'], ['is', 'es'], ['ix', 'ices'], ['ex', 'ices']]) {
      if (w.length > one.length + 2 && w.endsWith(one)) add(w.slice(0, -one.length) + many);
      if (w.length > many.length + 2 && w.endsWith(many)) add(w.slice(0, -many.length) + one);
    }
    return out;
  }

  /* ---------------------------------------------------------- how far apart
     A slip costs 1; one that a finger or an ear makes easily costs less: the key beside the right one, two
     letters swapped, a double letter written once, one vowel for another, letters that sound alike */
  const SWAP = (() => {
    const at = {}, m = new Float64Array(676).fill(1), put = (a, b, v) => { const i = a.charCodeAt(0) - 97, j = b.charCodeAt(0) - 97; m[i * 26 + j] = Math.min(m[i * 26 + j], v); m[j * 26 + i] = Math.min(m[j * 26 + i], v); };
    ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].forEach((r, y) => { [...r].forEach((c, x) => { at[c] = [x + [0, 0.25, 0.75][y], y]; }); });
    for (const a in at) for (const b in at) if (a < b && Math.abs(at[a][0] - at[b][0]) < 1.1 && Math.abs(at[a][1] - at[b][1]) <= 1) put(a, b, 0.75);
    for (const p of ['ck', 'cs', 'sz', 'kq', 'cq', 'gj', 'vw', 'fv', 'fp', 'mn', 'bp', 'dt', 'xs', 'xz', 'xk']) put(p[0], p[1], 0.65);
    for (const a of 'aeiouy') for (const b of 'aeiouy') if (a < b) put(a, b, 0.65);
    return m;
  })();
  const swap = (a, b) => (a > 96 && a < 123 && b > 96 && b < 123 ? SWAP[(a - 97) * 26 + b - 97] : 1), H = 104, E = 101;
  /** one letter more: after the same letter, a silent h, or an e at the end, it is hardly one */
  const extra = (s, i, c) => (i > 0 && c === s.charCodeAt(i - 1) || c === s.charCodeAt(i + 1) ? 0.5 : i === 0 ? 1.35 : c === H || c === E && i === s.length - 1 ? 0.7 : 1);
  /** the letters in it, a bit each: two spellings that share too few cannot be near, and need no measuring */
  const letters = s => { let m = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i) - 97; if (c >= 0 && c < 26) m |= 1 << c; } return m; };
  const count = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  const ROWS = [0, 1, 2, 3].map(() => new Float64Array(LONG + 2));
  /** the cost of the way from what was typed to a name; more than `most`: at least that much */
  function cost(a, b, most) {
    const la = a.length, lb = b.length, plus = ROWS[3]; let two = ROWS[0], one = ROWS[1], now = ROWS[2];
    if (a === b) return 0;
    if (Math.abs(la - lb) * 0.5 > most || la > LONG || lb > LONG) return most + 1;
    one[0] = 0; for (let j = 1; j <= lb; j++) one[j] = one[j - 1] + (plus[j] = extra(b, j - 1, b.charCodeAt(j - 1)));
    for (let i = 1; i <= la; i++) {
      const x = a.charCodeAt(i - 1), more = extra(a, i - 1, x), x1 = i > 1 ? a.charCodeAt(i - 2) : 0; let low = now[0] = one[0] + more;
      for (let j = 1; j <= lb; j++) {
        const y = b.charCodeAt(j - 1);
        let v = x === y ? one[j - 1] : one[j - 1] + swap(x, y) + (i === 1 && j === 1 ? 0.35 : 0);      // the first letter is seldom the wrong one
        if (one[j] + more < v) v = one[j] + more; if (now[j - 1] + plus[j] < v) v = now[j - 1] + plus[j];
        if (i > 1 && j > 1 && x !== y && x1 === y && x === b.charCodeAt(j - 2) && two[j - 2] + 0.7 < v) v = two[j - 2] + 0.7;
        now[j] = v; if (v < low) low = v;
      }
      if (low > most) return most + 1;
      const r = two; two = one; one = now; now = r;
    }
    return one[lb];
  }
  /** a name as it is heard, roughly: two spellings with the same one are the same word to somebody who writes by ear */
  function heard(s) {
    return s.replace(/^(?:kn|gn|pn|mn)/, 'n').replace(/^ps/, 's').replace(/^wr/, 'r').replace(/^x/, 's').replace(/tsch|tch|sch|sh|ch(?![rl])/g, '1').replace(/ph/g, 'f').replace(/wh/g, 'v').replace(/w/g, 'v').replace(/th/g, 't')
      .replace(/([aeiou])gh/g, '$1').replace(/ck|cq|qu?/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/g(?=[eiy])|dg/g, 'j').replace(/x/g, 'ks').replace(/z/g, 's').replace(/h/g, '')
      .replace(/[aeiouy]+$/, m => (m === 'e' ? '' : 'a')).replace(/[aeiouy]+/g, 'a').replace(/(.)\1+/g, '$1');
  }
  /** how much a name of so many letters forgives, and how much more it takes for "Did you mean" */
  const sure = n => (n < 4 ? 0 : n < 5 ? 0.7 : n < 6 ? 1.05 : n < 8 ? 1.1 : n < 10 ? 1.7 : n < 13 ? 2.2 : n < 17 ? 2.8 : 3.4), perhaps = n => (n < 4 ? 0 : n < 5 ? 1 : sure(n) + (n < 6 ? 0.3 : 0.8));
  /** is it a word of its own (KNOWN, at the end of this file)? A real word is never bent into an answer, only asked about */
  const known = w => { if (elsewhere(w)) return true; if (!KNOWN) { const b = atob(WORDS()); KNOWN = Uint8Array.from(b, c => c.charCodeAt(0)); } const m = KNOWN.length * 8; let a = 2166136261, z = 5381; for (let i = 0; i < w.length; i++) { const c = w.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; z = (Math.imul(z, 33) ^ c) >>> 0; } for (let i = 0; i < 5; i++) { const q = (a + i * ((z | 1) >>> 0)) % m; if (!(KNOWN[q >> 3] & 1 << (q & 7))) return false; } return w.length > 2; };
  let KNOWN = null, ELSE = null;
  /** every spelling in all the lists: Proetus is somebody, and not Proteus with a slip in it */
  const elsewhere = w => { if (!ELSE) ELSE = Object.keys((N.answers || {}).LIST || {}).map(p => read(p).close); return ELSE.some(m => m.has(w)); };

  const digits = s => s.replace(/\D/g, '');
  const SLIP = 6, NAMED = 5, RARE = 3, APART = 0.45;            // letters a reply's word needs before a slip in it is forgiven; a proper name's plural, or singular, needs 5:
                                                                // ios is not Io, heroes are not Hero; a rare one is that tier and deeper; APART: so much nearer than any other an answer must be
  /* the tiers: 0 Plankton, 1 Too Clever, 2 Schooler, 3 Rare, 4 Deep Cut, 5 One in a Krillion */
  const TIERS = 'PTSRDK', KRILLION = 5, worth = q => N.words.game.tiers[q][0];
  const READ = {};
  /** a prompt's list, read once, when it is first asked for */
  function read(prompt) {
    if (READ[prompt]) return READ[prompt];
    const A = N.answers || {}, src = (A.LIST || {})[prompt] || '', all = [], exact = new Map(), close = new Map(), near = [], reply = new Map(), strict = new Set((A.EXACT || []).map(fold));
    for (const part of src.split(';')) {
      const m = /^\s*([PTSRDK])\s+([^]+?)\s*$/.exec(part); if (!m) continue;
      const tier = TIERS.indexOf(m[1]);
      all.push({ name: m[2].split(',')[0].trim(), tier, p: worth(tier), keys: m[2].split(',').map(fold).filter(Boolean) });
    }
    const put = (k, e) => { if (!exact.has(k)) exact.set(k, e); if (!close.has(tight(k))) close.set(tight(k), e); }, by = (k, e, free) => { const t = tight(k); if (t.length > 3) near.push({ t, k, e, free, ear: null, has: -1 }); };
    for (const e of all) put(e.keys[0], e);                      // the names first: another's nickname never takes them
    for (const e of all) for (const k of e.keys) { put(k, e); if (exact.get(k) === e) by(k, e, !strict.has(k)); }
    const R = (A.REPLY || {})[prompt] || {};
    for (const id in R) for (const w of R[id]) { const k = fold(w); if (!exact.has(k)) { reply.set(k, id); if (tight(k).length >= SLIP && !strict.has(k)) by(k, { reply: id }, true); } }
    /* proper names (people, places, languages): nearly every longer one has a capital inside */
    const two = all.filter(e => / \p{L}/u.test(e.name)), proper = two.length > 4 && two.filter(e => / \p{Lu}/u.test(e.name)).length > two.length * 0.6;
    return (READ[prompt] = { all, exact, close, near, reply, latin: ['cell', 'sea', 'bone'].includes(prompt), proper: proper || ['space', 'language', 'composer', 'myth', 'code'].includes(prompt), people: two.length > all.length * 0.6 && proper });
  }
  /** has it a word in it that is a word of its own, and not one of the name's (q: { k, e, c } of around())? */
  function other(L, s, q) {
    const a = s.split(' '), b = q.k.split(' '), t = tight(q.k), z = a.length - 1, own = w => !!q.e.keys && q.e.keys.includes(w), real = w => known(w) && !own(w);
    if (!z && b.length > 1) return real(s) && s !== t;
    if (L.people && z && a.length === b.length && a[z] === b[z] && q.c <= 0.6 && q.e.tier < RARE) return false;      // Conner Bedard: the last name is right, the first is only spelled the other way, and most people know him
    return a.length === b.length ? a.some((w, i) => w !== b[i] && (real(w) || z > 0 && b[i].length < 4 && !own(w))) : a.some(w => !b.includes(w) && real(w) && !(w.length > 3 && t.includes(w)));
  }
  const EASY = 0.75, ONE = 1.05;                               // what a rare name forgives: one easy slip, or in a long one that is nobody's name one letter
  /** what it may have been, nearest first: [{ e, c: the cost, ok: near enough to take it as it is }], one for each answer */
  function around(L, s) {
    const t = tight(s), ear = heard(t), d = digits(t), has = letters(t), best = new Map();
    if (t.length < 3) return [];
    for (const q of L.near) {
      const n = q.t.length, most = perhaps(n) + 0.5; if (Math.abs(n - t.length) > 4) continue;
      if (q.has < 0) q.has = letters(q.t); const miss = Math.max(count(has & ~q.has), count(q.has & ~has)) * 0.5; if (miss * 0.6 > most || digits(q.t) !== d) continue;
      if (q.ear === null) q.ear = heard(q.t); const by = ear.length > 3 && ear === q.ear ? 0.6 : 1; if (miss * by > most) continue;      // it sounds the same: hardly a slip
      const c = cost(t, q.t, most / by) * by;
      if (c > most) continue;
      const slack = q.e.tier >= RARE ? (n < 8 ? 0.3 : L.proper ? 0.5 : 0) : n > 7 && L.proper ? 0.3 : 0, id = q.e.reply || q.e, was = best.get(id), r = c + (q.e.tier >= RARE ? 0.12 : 0);      // of two as near, the better known; a short rare name forgives less
      if (was && was.r <= r) continue;
      best.set(id, { e: q.e, c, r, ok: q.free && c <= Math.min(sure(n) - slack, q.e.tier < RARE || q.e.reply ? 9 : !L.proper && n > 9 ? ONE : EASY) && !(L.proper && n < NAMED && c > 0.5), near: c <= perhaps(n), k: q.k, n });
    }
    return [...best.values()].sort((a, b) => a.r - b.r);
  }
  /** the one answer that is near enough, and nearer than any other; undefined: there is none */
  function slip(L, s) {
    const A = around(L, s), a = A[0];
    if (!a || !a.ok || (A[1] && A[1].r - a.r < (A[1].e.tier - a.e.tier > 2 ? 0.1 : APART) && !(A[1].e.reply && a.e.reply)) || other(L, s, a)) return undefined;
    return a.e;
  }
  /* words people put round an answer: goalie blocker, planet Mars, the English language, the hip bone, the goddess Athena, Python 3.12 */
  const ROUND = { gear: /^(?:goalie|goaltender|hockey) (?=.)/, space: /^(?:planet|moon) (?=.)|(?!^) (?:planet|moon)$/, language: /(?!^) language$/, bone: /^(?:left|right) (?=.)|(?!^) (?:bones?|tendons?)$/, myth: /^(?:greek |river )?(?:god|goddess|titan|titaness|hero|king|queen|nymph|monster) (?=.)|^(?:greek|river) (?=.)/, code: /^(c|php|ada|[a-z ]{4,}?) ?\d[\d ]*$|(?!^) (?:(?:programming |scripting )?lang(?:uage)?|programming|coding|code)$/ };      // a group: what stays
  const bare = (prompt, s) => (ROUND[prompt] ? s.replace(ROUND[prompt], (m, stay) => (typeof stay === 'string' ? stay : '')) : s);
  function match(prompt, text) {
    const s = fold(text), fits = s && s.length <= LONG, t = fits ? bare(prompt, s) : '', two = t && t !== s;
    let m = plain(prompt, text); if (m || !fits) return m;
    if (two && (m = plain(prompt, t)) && !m.empty) return m;      // both as they are, before a slip in either: an ACL tendon is the ACL, and not another tendon misspelled
    return slipped(prompt, s) || (two ? slipped(prompt, t) : null) || (read(prompt).people ? called(prompt, s) : null);
  }
  /** somebody by the first name and the last, without what stands between: Wolfgang Mozart. Of two, the better known */
  function called(prompt, s) {
    const w = s.split(' '), a = w[0], z = w[w.length - 1]; let hit = null;
    if (w.length < 2) return null;
    for (const e of read(prompt).all) for (const k of e.keys) { const q = k.split(' '); if (q.length > 2 && q[0] === a && q[q.length - 1] === z && (!hit || e.tier < hit.tier)) hit = e; }
    return hit ? { name: hit.name, p: hit.p, tier: hit.tier, how: 'called' } : null;
  }
  const is = (e, how) => ({ name: e.name, p: e.p, tier: e.tier, how });
  /** as it is, or another form of it */
  function plain(prompt, text) {
    const raw = String(text === undefined || text === null ? '' : text);
    if (!raw.trim()) return { empty: true };
    if (raw.length > LONG) return null;
    const s = fold(raw), L = read(prompt);
    if (!s) return null;                                         // only marks, or a picture
    if (L.exact.has(s)) return is(L.exact.get(s), 'exact');
    if (L.reply.has(s)) return { reply: L.reply.get(s) };
    if (L.close.has(tight(s))) return is(L.close.get(tight(s)), 'spaces');
    const F = L.proper && tight(s).length < NAMED ? [] : forms(s, L.latin).filter(f => !L.proper || tight(f).length >= NAMED);
    for (const f of F) if (L.exact.has(f)) return is(L.exact.get(f), 'plural');
    for (const f of F) if (L.reply.has(f)) return { reply: L.reply.get(f) };
    for (const f of F) if (L.close.has(tight(f))) return is(L.close.get(tight(f)), 'plural');
    return null;
  }
  /** with a slip in it, also in its plural; a rare name has none */
  function slipped(prompt, s) {
    const L = read(prompt); let e = slip(L, s);
    if (!e && /[^s]s$/.test(s) && !known(s)) { e = slip(L, s.slice(0, -1)); if (e && !e.reply && L.proper && e.tier >= RARE) e = undefined; }
    return e ? (e.reply ? { reply: e.reply } : is(e, 'slip')) : null;
  }
  /** too far to ask about: more than a quarter of it is different, or more than a third of one of its words. Michael Jackson is not Mike Johnson */
  function far(s, a) { const x = s.split(' '), y = a.k.split(' '), most = (n, k) => Math.max(1, n * k); return a.c > most(a.n, 0.27) || x.length === y.length && x.length > 1 && x.some((w, i) => cost(w, y[i], 9) > most(Math.max(w.length, y[i].length), 0.35)); }
  /** what somebody may have meant who typed what match() does not take: one answer or two, to be asked about */
  function maybe(prompt, text) {
    const s0 = fold(text), L = read(prompt), out = [], put = e => { if (e && !e.reply && !out.some(o => o.name === e.name)) out.push(is(e, 'asked')); };
    if (!s0 || s0.length > LONG) return out;
    for (const s of new Set([s0, bare(prompt, s0)])) {
      const words = s.split(' ');
      if (words.length > 1) { const k = [...words].sort().join(' '); for (const q of L.near) if (!q.e.reply && q.k.length === s.length && q.k.split(' ').sort().join(' ') === k) put(q.e); }      // crab spider, spider crab
      const A = around(L, s).filter(a => a.near && !a.e.reply && !far(s, a) && !(other(L, s, a) && a.c > sure(a.n)) && !(tight(s).length < 4 && known(s)));
      for (const a of A) if (out.length < 2 && a.r - A[0].r < APART && !(a.e.tier > RARE && A[0].e.tier < RARE)) put(a.e);      // of two the known one alone, if the other is a Deep Cut
      if (!out.length && words.length > 1 && s.length > 8) { const has = [...new Set(L.near.filter(q => !q.e.reply && (' ' + q.k + ' ').includes(' ' + s + ' ')).map(q => q.e))]; if (has.length === 1) put(has[0]); }      // most of a long name
      if (out.length) break;
    }
    return out.slice(0, 2);
  }
  function lastFit(list, v) { let i = 0; while (i + 1 < list.length && v >= list[i + 1][0]) i++; return i; }
  const tier = p => lastFit(N.words.game.tiers, p);
  const deeper = (m, p) => Math.min(N.FLOOR, m + p * N.PER);
  /** the One in a Krillion of a prompt, each with the sentence about it: [[name, line]] */
  function gems(prompt) { const L = (N.words.game.rare || {})[prompt] || []; return read(prompt).all.filter(e => e.tier === KRILLION).map(e => [e.name, (L.find(a => a[0] === e.name) || [])[1] || '']); }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
  /* what the last dive was: its first prompt and the ones it went without. Kept in this browser, so that it holds for the next visit too */
  const LAST = 'v6.dive.last';
  let was = null;
  const before = () => { if (!was) { try { was = JSON.parse(localStorage.getItem(LAST)); } catch (e) { was = null; } if (!was || !Array.isArray(was.spare)) was = { first: '', spare: [] }; } return was; };
  /** the seven prompts of a dive: the ones the last dive went without are in it, the rest at random, all of them in any order,
      and never first the one that was first last time */
  function draw() {
    const all = Object.keys(N.words.game.asks).filter(k => read(k).all.length), w = before(), set = [...new Set(N.game.order || [])].filter(k => all.includes(k)).slice(0, 7);
    const rest = shuffle(all.filter(k => w.spare.includes(k) && !set.includes(k))).concat(shuffle(all.filter(k => !w.spare.includes(k) && !set.includes(k)))).slice(0, 7 - set.length);
    shuffle(rest); if (!set.length) while (rest.length > 1 && rest[0] === w.first) shuffle(rest);
    const out = set.concat(rest); N.game.order = null;
    was = { first: out[0], spare: all.filter(k => !out.includes(k)) };
    try { localStorage.setItem(LAST, JSON.stringify(was)); } catch (e) { /* a private window: it lasts as long as the page */ }
    return (N.game.drawn = out);
  }
  N.game = Object.assign(api => create(api), { match, maybe, fold, tier, deeper, list: p => read(p).all, gems, draw, known, order: null, drawn: null });

  if (typeof document === 'undefined') return;                  // in node: the pure part is all there is

  /* ============================================================== small pictures
     Each is a canvas of font pixels (one of its pixels is one --t), so it sits on the
     same grid as the letters beside it. */
  const P = V6.PAL, SL = P.slate, PL = P.plum, FL = P.flame, RED = P.groton, RK = P.topic.rink, DAY = P.ladder.day, NIGHT = P.ladder.night, INK = P.deep;
  function pic(cls) {
    const e = document.createElement('canvas'), c = e.getContext('2d'); let g = null, img = null;
    e.className = cls; e.setAttribute('aria-hidden', 'true'); e.width = e.height = 1;
    return { e, fit(w, h) { if (g && g.W === w && g.H === h) return g; g = new V6.Surface(w, h); e.width = w; e.height = h; e.style.width = 'calc(var(--t) * ' + w + ')'; e.style.height = 'calc(var(--t) * ' + h + ')'; img = c.createImageData(w, h); return g; },
      get g() { return g; }, show() { new Uint32Array(img.data.buffer).set(g.buf); c.putImageData(img, 0, 0); } };
  }
  const inside = (x, y, r) => x * x + y * y <= (r + 0.36) * (r + 0.36);
  /* what is seen from a depth: the light over it, the light under it, and what else is there */
  const VIEW = [[DAY[5], DAY[2]], [DAY[3], RK[2]], [RK[2], RK[1]], [RK[1], RK[0]], [NIGHT[3], NIGHT[0]], [FL[1], NIGHT[1]]];
  /** a porthole, its middle at (x, y), r 4 (9 px) or 7 (15 px). q: 0..5 the tier of its answer, 'none' no answer, 'now' the prompt that is open, null still to come */
  function porthole(g, x, y, r, q) {
    const big = r > 5, w = big ? 2 : 1, on = typeof q === 'number', rim = on ? [SL[8], SL[6], SL[5]] : q === 'now' ? [P.white, P.white, P.white] : [PL[4], PL[4], PL[3]];
    for (let j = -r; j <= r + 1; j++) for (let i = -r; i <= r; i++) if (inside(i, j - 1, r)) g.p(x + i, y + j, INK);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (!inside(i, j, r)) continue;
      const lit = i + j;
      if (!inside(i, j, r - w)) { g.p(x + i, y + j, lit < -r * 0.5 ? rim[0] : lit > r * 0.6 ? rim[2] : rim[1]); continue; }
      if (!on) { g.p(x + i, y + j, PL[1]); continue; }
      const V = VIEW[q], v = (j + r - w) / (2 * (r - w)), edge = q === 0 ? 0.42 : 0.5, soft = q === 0 ? 0 : big ? 0.36 : 0.2;
      g.p(x + i, y + j, q === 5 ? NIGHT[1] : v < edge + (soft ? (V6.bay(x + i, y + j) - 0.5) * soft : 0) ? V[0] : V[1]);
    }
    if (big && on) for (const [i, j] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) g.p(x + Math.sign(i) * 4, y + Math.sign(j) * 5, SL[3]);     // its bolts
    if (q === 'none') g.hl(x - (big ? 2 : 1), y, big ? 5 : 3, PL[5]);
    if (q === 0) { g.hl(x - (big ? 3 : 1), y, big ? 4 : 2, P.white); if (big) g.hl(x + 1, y + 2, 3, DAY[3]); }
    if (q === 1 && big) { g.p(x - 2, y - 2, P.white); g.p(x - 1, y - 1, DAY[4]); g.p(x + 2, y - 2, DAY[4]); g.p(x + 3, y - 1, DAY[4]); }
    if (q === 3 && big) { g.p(x - 2, y + 1, RK[2]); g.p(x + 2, y - 2, RK[2]); }
    if (q === 4) { g.p(x + 1, y, RK[2]); if (big) { g.p(x - 2, y + 2, RK[1]); g.p(x + 2, y, RK[3]); g.p(x + 1, y, RK[2]); } }
    if (q === 5) { const k = big ? 3 : 2; for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { const d = Math.abs(i) + Math.abs(j); if (d <= k) g.p(x + i, y + j, d > k - 1 ? FL[1] : d > k - 2 ? FL[3] : FL[5]); } }
  }
  /* what swims past the large porthole, one for each tier: something for the net, a baited hook, a school, a jelly, the
     lure of an anglerfish, and his krill, which looks in */
  const T = P.topic, spr = (rows, pal) => { let s = null; return () => s || (s = V6.sprite(rows, pal)); };
  const FAUNA = {
    pod: spr(['d.....d', '.d...d.', '..ggg..', '.gGwgg.', '.ggggd.', '..ggd..', '...d...', '..d.d..'], { g: T.build[2], G: T.build[3], w: P.deep, d: T.build[0] }),
    chain: spr(['gGgGgG', '.dddd.'], { g: T.build[1], G: T.build[2], d: T.build[0] }),
    star: spr(['.g.', 'gGg', '.g.'], { g: T.build[1], G: T.build[3] }),
    hook: spr(['......i.', '.....i.i', '......i.', '......i.', '......i.', '......i.', '.r....i.', 'rRr...i.', '.rRr..i.', '..rR..i.', '..i...i.', '..ii.ii.', '...iii..'], { i: INK, r: RED[2], R: RED[4] }),
    bold: spr(['...iiii...', 'i.imMMMii.', 'iimMmmKmmi', 'i.immmmmi.', '...iiii...'], { i: INK, m: T.research[2], M: T.research[3], K: P.deep }),
    fish: spr(['i.iii..', 'iisssi.', 'i.wwKwi', '...iii.'], { i: T.rink[0], s: SL[9], w: DAY[4], K: P.deep }),
    jelly: spr(['...vvvvv...', '..vVVVvvv..', '.vVwVvvvvd.', '.vVVvvvvvd.', 'vvvvvvvvvdd', 'v.vv.vv.v.d', '..m..m..m..', '.m..m..m...', '.m..m...m..', '..m..m..m..', '..m...m....', '.....m.....'], { v: T.music[2], V: T.music[3], w: P.white, d: T.music[1], m: T.music[2] }),
    angler: spr(['......rrrr......', '....rrDDDDrr....', 'r..rDDDDDDDDr...', 'drrDDDdDDKwDDr..', 'ddDDDDDDDDDDDDr.', 'ddDDddDDDw.w.w..', 'dddDDDdDD.......', 'd..dDDDDDww.w.w.', '....ddDDDDDDDDd.', '......dddddddd..'], { d: PL[2], D: PL[3], r: PL[4], K: P.deep, w: P.white })
  };
  const VR = 15;
  /** the large porthole, 31 px wide and its shadow, its middle at (x, y); q a tier or 'none' */
  function scene(g, x, y, q, t) {
    const on = typeof q === 'number', R = 11, put = (s, i, j, f) => { const a = s(); for (let v = 0; v < a.H; v++) for (let u = 0; u < a.W; u++) { const c = a.get(f ? a.W - 1 - u : u, v), X = i + u, Y = j + v; if (c && inside(X, Y, R)) g.p(x + X, y + Y, c); } };
    const beat = (n, k) => (V6.motion ? Math.floor(t * k + n * 0.37) & 1 : 0), line = q === 0 ? -5 : -99;
    for (let j = -VR; j <= VR + 1; j++) for (let i = -VR; i <= VR; i++) if (inside(i, j, VR) || inside(i, j - 1, VR)) g.p(x + i, y + j, INK);
    for (let j = -VR; j <= VR; j++) for (let i = -VR; i <= VR; i++) {
      if (!inside(i, j, VR - 1)) continue;
      const lit = i + j, v = (j + R) / (2 * R), n = (V6.bay(x + i, y + j) - 0.5) * 0.5;
      if (!inside(i, j, R)) { const o = !inside(i, j, VR - 2), e = inside(i, j, R + 1); g.p(x + i, y + j, e ? INK : o ? (lit < -9 ? SL[9] : lit > 9 ? SL[4] : SL[7]) : lit < -9 ? SL[8] : lit > 9 ? SL[5] : SL[6]); continue; }
      if (!on) { g.p(x + i, y + j, PL[1]); continue; }
      const wave = q === 0 ? line + ((i + 40 + beat(0, 1.5) * 2) % 6 < 3 ? 0 : 1) : -99;
      g.p(x + i, y + j, j < wave ? DAY[5] : j === wave ? P.white : q === 5 ? (Math.abs(i * 0.8) + Math.abs(j) + n * 5 < 9 ? FL[0] : P.flameDeep) : v + n < 0.5 ? (q ? VIEW[q][0] : DAY[3]) : VIEW[q][1]);
    }
    for (const [i, j] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) { g.p(x + i, y + j, SL[3]); g.p(x + i + 1, y + j, SL[3]); g.p(x + i, y + j + 1, SL[9]); g.p(x + i + 1, y + j + 1, SL[4]); }     // its bolts
    if (q === 'none') { g.r(x - 4, y, 9, 1, PL[5]); return; }
    if (q === 0) { put(FAUNA.pod, -7, -2 + beat(0, 1.3)); put(FAUNA.chain, 2, 1 + beat(1, 1)); put(FAUNA.star, 0, 6 - beat(2, 1.1)); put(FAUNA.star, 6, -3 + beat(1, 0.9)); }
    if (q === 1) { for (let j = -R; j < -5; j++) if (inside(6, j, R)) g.p(x + 6, y + j, P.white); put(FAUNA.hook, 0, -5); put(FAUNA.bold, -10 - beat(0, 1.2), 1); }
    if (q === 2) for (const [k, i, j] of [[0, -9, -7], [1, 0, -9], [2, -3, -3], [3, 4, -2], [4, -10, 2], [5, -1, 3], [6, 5, 5]]) put(FAUNA.fish, i + beat(k, 1.6), j);
    if (q === 3) put(FAUNA.jelly, -5, -7 + beat(0, 1.1));
    if (q === 4) {
      const L = [6, -8 + beat(0, 1)];
      for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j), X = L[0] + i, Y = L[1] + j; if (inside(X, Y, R) && d < 5 && V6.bay(x + X, y + Y) < 1.05 - d * 0.22) g.p(x + X, y + Y, d < 2.6 ? T.shared[1] : T.shared[0]); }
      put(FAUNA.angler, -10, -1);
      for (const [i, j] of [[0, -2], [0, -3], [1, -4], [1, -5], [2, -6], [3, -7], [4, -7]]) g.p(x + i, y + j, PL[4]);
      g.r(x + L[0] - 1, y + L[1] - 1, 3, 3, T.shared[3]); g.p(x + L[0], y + L[1], P.white); g.p(x + 0, y + 2, T.shared[3]);
    }
    if (q === 5) {
      if (!krillPic && N.krill) { krillPic = new V6.Surface(30, 18); N.krill.draw(krillPic, 15, 9, {}); }
      const m = beat(0, 1.2); for (const [i, j] of [[-8, -5], [7, -7], [-6, 7], [6, 7], [0, -10], [-3, 9], [9, 3]]) if ((i + j + m) & 1 && inside(i, j, R)) g.p(x + i, y + j, FL[3]);
      if (krillPic) put(() => krillPic, -18, -8 + m); else porthole(g, x, y, 7, 5);
    }
    g.p(x - 7, y - 6, P.white); g.p(x - 6, y - 7, P.white); g.p(x - 5, y - 8, P.white); g.p(x - 8, y - 4, P.white);      // the glass
  }
  let krillPic = null;
  /* a picture for each prompt, 13 x 12 with its outline: where there is no room for its name (all the answers, on a phone) */
  const FACES = {
    sea: [['....oo.....', '..oOOOo...o', '.oOwOOOo.oo', 'OKOwOOwOooo', 'OOOwOOwOooo', '.oOwOOOo.oo', '..ooooo...o', '....oo.....'], { o: FL[2], O: FL[3], w: FL[5], K: P.deep }],
    hockey: [['..........s', '.........sS', '........sS.', '.......sS..', '......sS...', '.....sS....', '....sS.....', 'wwwwwS.....', 'WWWWW.KKKK.', '......kkkk.'], { s: P.skin[1], S: P.wood[3], w: P.white, W: PL[5], k: SL[2], K: SL[5] }],
    strings: [['...s....h..', '..sSs...hb.', '...S....hb.', '.wwWWd..hb.', '.wWkWd..hb.', '..WkW...hb.', '.wWkWd..hb.', 'wwWkWWd.hb.', 'wWWkWWd.hb.', '.dWWWd...b.'], { w: P.skin[1], W: P.wood[4], d: P.wood[2], k: P.wood[0], b: P.wood[3], h: P.white, s: P.wood[4], S: P.skin[3] }],
    cell: [['...cccc...', '.ccCCCCcc.', '.cCCCCmCc.', 'cCCnnCCCCc', 'cCnNNnCCmc', 'cCnNnnCCCc', 'cCCnnCCCCc', '.cCCCmCCc.', '.ccCCCCcc.', '...cccc...'], { c: T.research[2], C: T.research[1], n: T.music[1], N: T.music[3], m: FL[3] }],
    space: [['....pppp...', '..ppPPPPd..', '..pPPPPPd.r', '.pPPPPPPrrr', '.pPPPrrrRd.', 'rrrrrRPPPd.', 'rR.PPPPPd..', '...ddddd...'], { p: P.skin[2], P: P.skin[1], d: P.skin[0], r: T.music[3], R: T.music[2] }],
    language: [['.wwwwwww...', 'wwwwwwwww..', 'wkkkwkkww..', 'wwwwwwwww..', '.wwwwPPPPp.', '.ww.PPPPPPp', '.w..PKKKKPp', '....PPPPPPp', '.....pppppp', '.........p.'], { w: P.white, k: PL[4], p: T.rink[2], P: T.rink[3], K: T.rink[0] }],
    composer: [['...mmmmmmmm', '...mMMMMMMm', '...m......m', '...m......m', '...m......m', '...m......m', '.mmm...mmmm', 'mmMM..mmMMM', 'mMMM..mMMM.', '.MM....MM..'], { m: T.music[3], M: T.music[2] }],
    bone: [['.ww.....ww.', 'wwWw...wwWb', 'wWWwwwwwWWb', '.wWWWWWWWb.', 'wWWbbbbWWWb', 'wWWb...wWWb', '.bb.....bb.'], { w: P.white, W: PL[6], b: PL[4] }],
    myth: [['.....w.....', '...wwwww...', '.wwwmmmwww.', 'wwwwwwwwwww', 'ws.ws.ws.ws', 'ws.ws.ws.ws', 'ws.ws.ws.ws', 'ws.ws.ws.ws', 'mmmmmmmmmmm', 'wwwwwwwwwww'], { w: P.white, s: PL[4], m: PL[6] }],
    code: [['sssssssssss', 'skkkkkkkkkS', 'skggggkkkkS', 'skkkbbbbbkS', 'skkkppkkkkS', 'skgggkkkkkS', 'skkkkkkkkkS', 'SSSSSSSSSSS', '....sSS....', '..ssssSSS..'], { s: SL[6], S: SL[4], k: SL[1], g: T.build[2], b: T.rink[2], p: FL[3] }]
  };
  FACES.gear = FACES.hockey;
  /** the picture of a prompt, in the middle of its place */
  function badge(p, k) { const g = p.fit(13, 12), a = FACES[k]; g.clear(0); if (a) { a.s = a.s || V6.sprite(a[0], a[1], { outline: INK }); g.blit(a.s, (13 - a.s.W) >> 1, (12 - a.s.H) >> 1); } p.show(); }
  /** one small porthole by itself; q as porthole()'s */
  function hole(p, q) { const g = p.fit(9, 10); g.clear(0); porthole(g, 4, 4, 4, q); p.show(); }
  /* the weight an answer is: steel, with a red band, on a line */
  const KILO = spr(['...kkk...', '..kS.mk..', '..k...k..', '.kkkkkkk.', 'kwSSSsssk', 'kRRRRrrrk', 'kSSsssmmk', 'kSsssmmmk', '.kkkkkkk.'], { k: INK, w: P.white, S: SL[8], s: SL[6], m: SL[4], R: RED[4], r: RED[2] });
  /** the shaft beside the ladder: its six steps, h px each, the line, and the weight that goes down it. y: the row of the weight's middle (null: there is
      none), at: the step it has come to (those above it are lit), on: it has stopped there; tight: how far the line hums, px */
  const SHAFT = 27;
  function shaft(p, n, h, y, at, on, hum) {
    const g = p.fit(SHAFT, n * h), mid = i => i * h + (h >> 1); g.clear(0);
    g.vl(21, mid(0), (n - 1) * h, SL[4]);
    for (let i = 0; i < n; i++) {
      const lit = i <= at; if (i === at) g.hl(on ? 9 : 11, mid(i), 6, on ? P.white : SL[8]);
      porthole(g, 21, mid(i), 4, lit ? i : null);
      g.p(16, mid(i) - 1, lit ? SL[8] : SL[4]); g.p(16, mid(i), lit ? SL[8] : SL[4]); g.p(15, mid(i), lit ? SL[7] : SL[4]);
    }
    if (y === null) return p.show();
    const Y = Math.round(y);
    for (let j = 0; j < Y - 5; j++) { const x = 5 + (hum ? Math.round(Math.sin(j * 0.55 + V6.t * 60) * hum * Math.sin(Math.PI * j / Math.max(1, Y - 5))) : 0); g.p(x, j, j & 1 ? SL[6] : SL[8]); }
    g.blit(KILO(), 1, Y - 5); p.show();
  }
  /** the row of seven. at: how many of them can be seen (the end shows them one by one); hang: the end again, where each hangs
      from the ice on a line as long as its answer was deep: px a tier; pop: the one that was filled just now, with a ring round it */
  function marks(p, run, now, r, gap, at, hang, pop) {
    const d = r * 2 + 1, y0 = hang ? 6 : 0, g = p.fit(7 * d + 6 * gap, y0 + d + 1 + 5 * (hang || 0));
    g.clear(0);
    if (hang) { g.hl(0, 0, g.W, DAY[5]); g.hl(0, 1, g.W, DAY[3]); for (let x = 0; x < g.W; x++) { const n = V6.hash(x >> 2, 5, 3); if (n > 0.35) g.p(x, 2, DAY[2]); if (n > 0.8) g.p(x, 3, RK[2]); } }
    for (let i = 0; i < 7; i++) {
      const a = run[i], q = a && i < at ? (a.p ? a.tier : 'none') : i === now ? 'now' : null, x = r + i * (d + gap), y = y0 + r + (typeof q === 'number' ? q : 0) * (hang || 0);
      if (hang && i >= at) continue;
      if (hang) for (let j = 3; j < y - r; j++) if (j % 3) g.p(x, j, SL[7]);
      porthole(g, x, y, r, q);
      if (i === pop) for (const [a, b] of [[-3, -4], [3, -4], [-3, 4], [3, 4], [-4, -3], [4, -3], [-4, 3], [4, 3]]) g.p(x + a, y + b, P.white);
    }
    p.show();
  }
  /** his air: a tank lying down, its rubber foot at the left, the valve and the gauge at the right. W font px long, what is
      left of it 0..1, s the seconds on the gauge; low: the last five; B: the bubbles on their way up from the valve */
  const TANK = { h: 24, y: 6, foot: [4, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 4], neck: [9, 6, 4, 3, 2, 1, 1, 0, 0, 1, 1, 2, 3, 4, 6, 9] };
  const STEEL = [SL[8], SL[9], SL[8], SL[8], SL[7], SL[7], SL[7], SL[6], SL[6], SL[6], SL[6], SL[5], SL[5], SL[4]];
  function tank(p, W, k, s, low, t, B) {
    const g = p.fit(W, TANK.h), y = TANK.y, x1 = W - 32; g.clear(0);
    /* the neck, the valve with its red wheel, the hose to the gauge */
    g.r(x1 - 2, y + 4, 14, 8, INK); g.r(x1 - 2, y + 5, 9, 6, SL[5]); g.hl(x1 - 2, y + 5, 9, SL[8]); g.hl(x1 - 2, y + 6, 9, SL[7]);
    g.r(x1 + 6, y + 6, 8, 4, INK); g.r(x1 + 6, y + 7, 8, 2, SL[4]); g.hl(x1 + 6, y + 7, 8, SL[6]);
    g.r(x1 + 1, y + 1, 4, 4, INK); g.r(x1 + 2, y + 1, 2, 4, SL[6]);
    g.r(x1 - 1, y - 2, 8, 4, INK); g.r(x1, y - 1, 6, 2, RED[3]); g.hl(x1, y - 1, 6, RED[4]);
    /* the steel, lit from above, on a dark foot */
    for (let j = 0; j < 16; j++) {
      const a = TANK.foot[j], b = x1 - TANK.neck[j]; g.hl(a, y + j, b - a, INK); if (j < 1 || j > 14) continue;
      g.hl(a + 1, y + j, b - a - 2, STEEL[j - 1]); g.hl(a + 1, y + j, Math.max(0, 8 - a), j < 4 ? PL[4] : j < 9 ? PL[3] : PL[2]); g.p(8, y + j, INK);
    }
    for (const q of [13, x1 - 13]) { g.vl(q, y + 1, 14, RED[2]); g.vl(q + 1, y + 1, 14, RED[2]); g.hl(q, y + 1, 2, RED[4]); g.hl(q, y + 2, 2, RED[3]); g.hl(q, y + 14, 2, RED[1]); }
    /* the glass along it, and what is left behind it */
    const gx = 19, gw = x1 - 19 - 18, n = Math.round(gw * V6.clamp(k, 0, 1)), C = low ? [FL[4], FL[3], FL[3], FL[3], FL[2], FL[1]] : [RK[3], RK[2], RK[2], RK[2], RK[2], RK[1]];
    g.rr(gx - 2, y + 4, gw + 4, 10, INK); g.hl(gx - 1, y + 13, gw + 2, SL[8]);
    g.r(gx - 1, y + 5, gw + 2, 7, INK); g.r(gx, y + 5, gw, 6, PL[1]); g.hl(gx, y + 5, gw, PL[0]);
    for (let j = 0; j < 6; j++) if (n > 0) g.hl(gx, y + 5 + j, n, C[j]);
    if (n > 1 && k < 1) g.vl(gx + n - 1, y + 5, 6, low ? FL[5] : DAY[5]);
    for (let i = 1; i < 5; i++) g.vl(gx + Math.round(gw * i / 5), y + 10, 2, INK);
    for (let i = 0; i < 5; i++) { const u = ((V6.motion ? t * (4 + i * 1.3) : 0) + i * 23) % Math.max(1, gw); if (u < n - 4) { g.p(gx + Math.floor(u), y + 7 + (i * 2) % 3, low ? FL[5] : P.white); } }
    /* the gauge */
    const cx = W - 10, cy = y + 7;
    for (let j = -10; j <= 10; j++) for (let i = -10; i <= 9; i++) {
      const d = Math.hypot(i + 0.5, j); if (d > 9.7) continue;
      g.p(cx + i, cy + j, d > 8.7 ? INK : d > 7.6 ? (low ? FL[i + j < 0 ? 4 : 2] : i + j < -4 ? SL[9] : i + j > 5 ? SL[5] : SL[7]) : d > 6.7 && j < 0 && i < 1 ? SL[9] : P.white);
    }
    const str = String(s), w = g.measure(str); g.text(str, cx - Math.ceil(w / 2), cy - 3, low ? RED[2] : P.ink, { shadow: null });
    for (const b of B) { const u = b.t / 0.9, bx = x1 + 2 + Math.round(Math.sin(b.t * 9 + b.s) * 1.4), by = y - 3 - Math.floor(u * 4); g.p(bx, by, DAY[5]); if (b.r) { g.p(bx + 1, by, RK[2]); g.p(bx, by + 1, RK[2]); g.p(bx + 1, by + 1, RK[2]); } }
    p.show();
  }
  /** the same air with no room for a tank, in the row of the prompt's number: only its glass, and the seconds beside it */
  const DIAL = 15;
  function tube(p, W, k, s, low, t) {
    const g = p.fit(W, 10), w = W - DIAL, n = Math.round((w - 4) * V6.clamp(k, 0, 1)), C = low ? [FL[4], FL[3], FL[3], FL[1]] : [RK[3], RK[2], RK[2], RK[1]], str = String(s); g.clear(0);
    g.rr(0, 1, w, 8, INK); g.r(1, 2, w - 2, 6, SL[6]); g.hl(1, 2, w - 2, SL[8]); g.r(2, 3, w - 4, 4, PL[1]);
    for (let j = 0; j < 4; j++) if (n > 0) g.hl(2, 3 + j, n, C[j]);
    if (n > 1 && k < 1) g.vl(1 + n, 3, 4, low ? FL[5] : DAY[5]);
    for (let i = 0; i < 5; i++) { const u = ((V6.motion ? t * (4 + i * 1.3) : 0) + i * 31) % Math.max(1, w - 4); if (u < n - 4) g.p(2 + Math.floor(u), 4 + (i & 1), low ? FL[5] : P.white); }
    g.text(str, W - g.measure(str), 1, low ? FL[4] : P.white, { shadow: null });
    p.show();
  }

  /* ------------------------------------------------------------ the water behind the words
     A canvas under everything in the window. Bubbles rise in it, drops jump out of the slot somebody types into, and what
     belongs to a tier swims by, as a shadow one step lighter than the panel: a word over it stays as readable as before.
     Nothing alive in it: nothing is drawn. out(x, y): a bubble has left by the top */
  const RIM = [[[0, 0]], [[0, -1], [-1, 0], [1, 0], [0, 1]], [[-1, -2], [0, -2], [1, -2], [-2, -1], [2, -1], [-2, 0], [2, 0], [-2, 1], [2, 1], [-1, 2], [0, 2], [1, 2]], [[-1, -3], [0, -3], [1, -3], [-2, -2], [2, -2], [-3, -1], [3, -1], [-3, 0], [3, 0], [-3, 1], [3, 1], [-2, 2], [2, 2], [-1, 3], [0, 3], [1, 3]]];
  const MANY = 110, SHADE = PL[3], rnd = (a, b) => a + Math.random() * (b - a);
  const SMALL = {
    krill: spr(['......a..', '.pppp.aa.', 'pppppppa.', 'p..p.p.p.'], { p: SHADE, a: SHADE }), krill2: spr(['......a..', '.pppp.aa.', 'pppppppa.', 'p.p.p.p..'], { p: SHADE, a: SHADE }),
    fish: spr(['p.ppp..', 'pppppp.', 'pppppkp', 'p.ppp..'], { p: SHADE, k: PL[2] }),
    mote: spr(['.m.', 'mMm', '.m.'], { m: T.build[1], M: T.build[2] })
  };
  const FLAMES = [FL[2], FL[3], FL[4]];
  function water(out) {
    const p = pic('dive-fx'), L = []; let blank = true;
    const add = o => { if (L.length < MANY && V6.motion) L.push(Object.assign({ t: 0, x: 0, y: 0, vx: 0, vy: 0, wait: 0, life: 9, k: 0 }, o)); };
    const W = {
      e: p.e, get w() { return p.g ? p.g.W : 0; }, get h() { return p.g ? p.g.H : 0; },
      fit(w, h) { if (!p.g || p.g.W !== w || p.g.H !== h) { p.fit(w, h); blank = false; } },
      clear() { L.length = 0; },
      /** another page: whatever swam over the last one is gone, and the bubbles go on up */
      turn() { for (let i = L.length - 1; i >= 0; i--) if (L[i].is !== 'b' && L[i].is !== 'd') L.splice(i, 1); },
      bubble(x, y, r, o) { add(Object.assign({ is: 'b', x, y, r: r === undefined ? Math.floor(rnd(0, 3)) : r, vy: -rnd(24, 46), k: rnd(0, 6) }, o)); },
      drop(x, y, vx, vy, c, o) { add(Object.assign({ is: 'd', x, y, vx, vy, c, life: 0.5 }, o)); },
      /** what goes with a tier, from the point (x, y) where the weight stopped */
      show(q, x, y) {
        const w = W.w, h = W.h;
        if (q === 0) for (let i = 0; i < 16; i++) add({ is: 's', s: SMALL.mote, x: x + rnd(-6, 60), y: y + rnd(-8, 20), vx: rnd(-5, 9), vy: -rnd(8, 26), wait: rnd(0, 0.35), life: rnd(1, 1.9), k: rnd(0, 6) });
        if (q === 1) add({ is: 'hook', x: w * 0.8, life: 1.9 });
        if (q === 2) for (let i = 0; i < 18; i++) add({ is: 's', s: SMALL.fish, x: -12 - rnd(0, 46), y: h * 0.5 + rnd(-0.34, 0.34) * h, vx: rnd(150, 200), vy: rnd(-5, 5), wait: rnd(0, 0.18), life: 3, k: rnd(0, 6), wob: 2 });
        if (q === 3) for (let i = 0; i < 3; i++) add({ is: 'jelly', x: w * (0.58 + i * 0.15), y: h + 8 + i * 16, vy: -rnd(56, 70), wait: i * 0.12, life: 3, k: i * 2 });
        if (q === 4) add({ is: 'lure', x: w * 0.82, y: h * 0.62, life: 2.1 });
        if (q === 5) {
          for (let i = 0; i < 46; i++) add({ is: 's', s: SMALL.krill, s2: SMALL.krill2, x: -14 - rnd(0, 80), y: rnd(0.05, 0.98) * h, vx: rnd(110, 190), vy: rnd(-12, 12), wait: rnd(0, 0.5), life: 4, k: rnd(0, 6), wob: 5 });
          for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), v = rnd(30, 95); W.drop(x, y, Math.cos(a) * v, Math.sin(a) * v - 20, FLAMES[i % 3], { life: rnd(0.4, 0.9) }); }
        }
      },
      frame(dt, t) {
        if (!p.g || (!L.length && blank)) return;
        const g = p.g; g.clear(0); blank = !L.length;
        for (let i = L.length - 1; i >= 0; i--) {
          const o = L[i]; if (o.wait > 0) { o.wait -= dt; continue; }
          o.t += dt; if (o.t > o.life) { L.splice(i, 1); continue; }
          o.x += o.vx * dt; o.y += o.vy * dt;
          if (o.is === 'b') {
            const x = Math.round(o.x + Math.sin(o.t * 5 + o.k) * (1 + o.r * 0.4)), y = Math.round(o.y);
            if (y < -3) { if (out && !o.in) out(x, 0); L.splice(i, 1); continue; }
            for (const [a, b] of RIM[Math.min(3, o.r)]) g.p(x + a, y + b, a + b < -o.r ? PL[4] : SHADE);      // a word over it stays as easy to read as before
          } else if (o.is === 'd') { o.vy += 260 * dt; g.p(o.x, o.y, o.c); }
          else if (o.is === 's') {
            const s = (o.s2 && Math.floor(o.t * 10 + o.k) & 1 ? o.s2 : o.s)(), y = o.y + (o.wob ? Math.sin(o.t * 6 + o.k) * o.wob : 0);
            if (o.x > g.W + 4) { L.splice(i, 1); continue; }
            g.blit(s, Math.round(o.x), Math.round(y));
          } else if (o.is === 'jelly') { const b = Math.sin(o.t * 7 + o.k), s = FAUNA.jelly(); o.y += b * 34 * dt; if (o.y < -14) { L.splice(i, 1); continue; } g.blit(s, Math.round(o.x), Math.round(o.y), { col: SHADE }); g.p(o.x + 5, o.y + 2, T.music[2]); g.p(o.x + 4, o.y + 3, T.music[2]); }
          else if (o.is === 'hook') {                              // it comes down, somebody tugs, it goes up
            const u = o.t / o.life, y = Math.round(u < 0.3 ? (u / 0.3 - 1) * 46 : u > 0.72 ? -(u - 0.72) / 0.28 * 60 : u > 0.5 && u < 0.62 ? 3 * (Math.floor(o.t * 16) & 1) : 0) + 12, X = Math.round(o.x);
            g.vl(X, 0, Math.max(0, y), PL[4]); g.blit(FAUNA.hook(), X - 6, y, { col: PL[4] }); g.r(X - 6, y + 6, 3, 3, RED[4]);
          } else if (o.is === 'lure') {                            // a light in the dark, and what holds it
            const u = o.t / o.life, k = Math.min(1, u * 5, (1 - u) * 4), X = Math.round(o.x), Y = Math.round(o.y), blink = Math.floor(o.t * 9) % 5 ? 1 : 0, R = Math.round(20 * k);
            for (let j = -R; j <= R; j++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, j); if (d < R && V6.bay(X + a, Y + j) < 0.5 - d / R * 0.5) g.p(X + a, Y + j, d < R * 0.4 ? T.shared[0] : SHADE); }
            if (k > 0.3) { g.blit(FAUNA.angler(), X - 17, Y + 5, { col: SHADE }); for (const [a, j] of [[-6, 5], [-5, 3], [-4, 1], [-2, 0]]) g.p(X + a, Y + j, PL[4]); }
            if (blink) { g.r(X - 1, Y - 1, 3, 3, T.shared[3]); g.p(X, Y, P.white); }
          }
        }
        p.show();
      }
    };
    return W;
  }

  /* ================================================================ the course */
  const store = {
    get() { try { const v = Number(JSON.parse(localStorage.getItem('v6.dive'))); return Number.isFinite(v) && v > 0 ? Math.min(v, N.FLOOR) : 0; } catch (e) { return 0; } },
    set(v) { try { localStorage.setItem('v6.dive', JSON.stringify(v)); } catch (e) { /* a private window: it lasts as long as the page */ } }
  };
  const fill = (s, o) => s.replace(/\{(\w)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  const doc = document;
  let made = 0, best = 0;

  function create(api) {
    const W = N.words.game, box = api.layer, id = 'dive-' + (++made);
    let lo = null, on = false, open = false, mode = 'off', wait = 0;
    let asks = [], n = 0, left = N.CLOCK, run = [], depth = 0, played = false, told = null, ended = null, asked = null, thinkIn = 0, shownAt = 0, view = '', sized = null, slim = false, beat = -1, quake = 0;
    const B = [], sel = {};
    best = best || store.get();

    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const button = (cls, text, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
    const say = text => { if (V6.ui && V6.ui.say) V6.ui.say(text); };
    const focus = e => { if (e) e.focus({ preventScroll: true }); };

    /* the window, and the key in the corner that leads back to it */
    const win = el('section', 'dive-win frame game-ui'); win.hidden = true; win.tabIndex = -1; win.setAttribute('aria-labelledby', id + '-h');
    const corner = button('dive-corner', '', () => back()); corner.hidden = true;
    const cornerWord = el('span'), cornerPic = pic('dive-corner-pic'); corner.append(cornerPic.e, cornerWord);
    /** its porthole: the water, and something that shines in it while the pointer or the focus is there */
    const lamp = lit => { const g = cornerPic.fit(9, 10); g.clear(0); porthole(g, 4, 4, 4, lit ? 5 : 2); cornerPic.show(); };
    for (const [k, lit] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) corner.addEventListener(k, () => lamp(lit));
    box.append(win, corner);
    /* the water behind the words; a bubble that reaches the window's upper edge goes on in the sea */
    const fx = water((x, r) => { if (sized && lo) api.puff((sized.x + x * sized.T) / lo.px, sized.y / lo.px - 2, r); });
    const spot = (e, u, v) => { const a = win.getBoundingClientRect(), b = e.getBoundingClientRect(), T = V6.stage.T || 2; return { x: (b.left - a.left + b.width * u) / T, y: (b.top - a.top + b.height * v) / T }; };      // a point of something in the window, in the water's px
    const MOVES = /^(?:.|Enter|Backspace|Delete|Arrow\w+|PageDown)$/u;                       // "any key": not Tab, Shift or the volume
    win.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (mode === 'all') leave(); else shut(); return; }
      const key = e.target.closest && e.target.closest('button, a'), press = e.key === 'Enter' || e.key === ' ';
      if (e.repeat && press && (e.target !== field || e.key === 'Enter')) { e.preventDefault(); return; }      // the Enter that sank him does not press the next key too
      if (mode === 'told' && MOVES.test(e.key) && !(key && press)) { e.preventDefault(); if (!e.repeat) onward(); }
      if (mode === 'all') browse(e);
    });
    /* a finger or a click on the window: what is still to come is there */
    win.addEventListener('pointerdown', e => { if (mode === 'told' && told && !told.done && !(e.target.closest && e.target.closest('button'))) hurry(); });

    /* a lit animal and its card lie over the window. Where the pointer is on the window (which is cut open for a moment as it
       opens, so that what is behind it feels the pointer) the animal has to let go, or the window could not be clicked there.
       One that has the focus of a key keeps it while the pointer only rests there, and lets go when the pointer moves or presses */
    const mouse = { x: -1, y: -1 };
    for (const k of ['pointermove', 'pointerdown']) doc.addEventListener(k, e => { const moved = k === 'pointerdown' || mouse.x !== e.clientX || mouse.y !== e.clientY; mouse.x = e.clientX; mouse.y = e.clientY; if (on && open) part(moved); }, { capture: true, passive: true });
    function part(all) {
      const h = box.parentNode.querySelector(all ? '.hot.on' : '.hot.on:not(:focus-visible)'); if (!h) return;
      const r = win.getBoundingClientRect(); if (mouse.x > r.left && mouse.x < r.right && mouse.y > r.top && mouse.y < r.bottom) V6.ui.release(h);
    }

    /* what every prompt has: its number and the seven portholes; the title */
    const top = el('div', 'dive-top'), countEl = el('p', 'dive-count'), row = pic('dive-marks'); top.append(countEl, row.e);
    const title = (cls, text) => { const h = el('h2', cls, text); h.id = id + '-h'; h.tabIndex = -1; return h; };
    const acts = (...b) => { const a = el('div', 'dive-acts'); a.append(...b.filter(Boolean)); return a; };

    /* ------------------------------------------------------------- the prompt */
    const field = el('input', 'dive-field'), slot = el('div', 'dive-slot'), msg = el('div', 'dive-msg'), form = el('form', 'dive-form'), air = pic('dive-air');
    Object.assign(field, { type: 'text', maxLength: 80, spellcheck: true, autocomplete: 'off', placeholder: W.field });
    for (const [k, v] of [['autocorrect', 'on'], ['enterkeyhint', 'go'], ['aria-labelledby', id + '-h'], ['aria-describedby', id + '-m'], ['data-1p-ignore', ''], ['data-lpignore', 'true']]) field.setAttribute(k, v);
    msg.id = id + '-m';
    const go = button('btn--go', W.go, () => {}), skip = button('', W.skip, () => none('skip'));
    const foot = el('div', 'dive-foot');                          // the tank and Skip; without room, Skip is up beside Sink
    go.type = 'submit'; form.noValidate = true; slot.append(field); form.append(slot, go);
    form.addEventListener('submit', e => { e.preventDefault(); answer(); });

    /* the letters land: the one that was typed falls into the slot, and the water jumps */
    const LAND = [0, 1, 2, 3].map(() => { const e = el('i', 'dive-letter'), b = el('b'); e.append(b); e.hidden = true; e.setAttribute('aria-hidden', 'true'); slot.append(e); return { e, b }; });
    const pen = doc.createElement('canvas').getContext('2d'); let penOf = '', typed = '', meant = '', turn = 0;
    const wide = s => { const f = getComputedStyle(field).font; if (f !== penOf) pen.font = penOf = f; return pen.measureText(s).width; };
    field.addEventListener('input', e => {
      const v = field.value, was = typed, swapped = !v.startsWith(was) && !was.startsWith(v) && (e.inputType === 'insertReplacementText' || (e.data && e.data.length > 1)); typed = v;
      if (swapped) meant = was; else if (!v) meant = '';          // the browser put another word there: what was typed may still be the answer
      if (asked) { const late = asked.late; hush(); if (late) { none('late'); return; } }
      if (win.classList.contains('is-kb')) win.classList.remove('has-msg');                    // a small window with a keyboard under it: what he hears stands where the prompt was until he types again
      if (e.isTrusted !== false) api.play('dive.type');
      if (!V6.motion || !open) return;
      const cs = getComputedStyle(field), T = V6.stage.T || 2, pad = parseFloat(cs.paddingLeft), added = v.length > was.length, x = pad + wide(v) - field.scrollLeft, room = field.clientWidth - pad;
      const at = spot(slot, 0, 0), X = at.x + Math.min(x, room) / T;
      if (added && v.length === was.length + 1 && v.startsWith(was) && x <= room + 1 && v[v.length - 1] !== ' ' && field.scrollLeft < 1) {
        const c = v[v.length - 1], L = LAND[turn++ % LAND.length], x0 = pad + wide(was);
        L.b.textContent = c; L.e.style.left = x0 + 'px'; L.e.style.width = Math.ceil(x - x0) + 'px'; L.e.hidden = false; L.e.classList.remove('is-in'); void L.e.offsetWidth; L.e.classList.add('is-in');
        L.e.onanimationend = () => { L.e.hidden = true; };
      }
      if (added) for (let i = 0; i < 3; i++) fx.drop(X + rnd(-2, 2), at.y, rnd(-26, 26), rnd(-58, -30), [RK[2], RK[3], DAY[4]][i], { life: 0.4 });
      else fx.bubble(X, at.y, v ? 1 : 2);
    });
    /** the question is taken back; its row keeps its height, so that nothing moves under the fingers */
    function hush() { if (!asked) return; asked = null; msg.style.minHeight = msg.offsetHeight + 'px'; msg.replaceChildren(); win.classList.remove('has-ask'); }

    /** no room for the tank's row: Skip is beside Sink, and the air is beside the prompt's number, where the portholes were. The seconds are always in view */
    function seatSkip(s) { slim = s; const to = s ? form : foot, up = s ? top : foot; if (skip.parentNode !== to) to.append(skip); if (air.e.parentNode !== up) { if (s) up.append(air.e); else up.prepend(air.e); } foot.hidden = s; }

    const words = (h, text) => { h.textContent = ''; text.split(' ').forEach((w, i) => { const s = el('span', '', w); s.style.setProperty('--i', i); h.append(i ? ' ' : '', s); }); return h; };
    const big = pic('dive-row'), eye = pic('dive-view'), line = pic('dive-shaft');
    /** build one face of the window */
    function face(how) {
      mode = how; win.dataset.mode = how; win.classList.remove('is-strip', 'is-no', 'has-msg', 'has-ask', 'is-miss'); asked = null; msg.style.minHeight = ''; if (how !== 'ask') air.e.remove();
      countEl.textContent = fill(W.count, { n: Math.min(7, n + 1) });
      const out = [];
      if (how === 'start') {
        out.push(title('dive-title', W.title), el('p', 'dive-line', W.line), el('p', 'dive-need', W.need), acts(button('btn--go', W.start, () => begin()), button('', W.around, () => shut())));
        out[1].id = id + '-s'; out[3].firstChild.setAttribute('aria-describedby', id + '-s');      // what the game is, for a screen reader on its first key
      } else if (how === 'ask') {
        msg.replaceChildren(); msg.hidden = true; field.value = typed = meant = ''; field.setAttribute('autocapitalize', read(asks[n]).proper ? 'words' : 'sentences');
        out.push(top, words(title('dive-ask'), W.asks[asks[n]]), form, msg);
        foot.replaceChildren(air.e, skip); out.push(foot); seatSkip(false);
      } else if (how === 'told') {
        const T = told, main = el('div', 'dive-main'), rest = el('div', 'dive-rest'), last = run.length >= asks.length;
        T.said = el('p', 'dive-tier', T.line); T.next = button('btn--go', last ? W.last : W.next, () => { if (T.done) next(); }); win.classList.toggle('is-miss', !T.p);
        if (T.p) {
          const took = el('div', 'dive-took'), by = el('div', 'dive-by'), s = el('p', 'dive-sum'); main.dataset.tier = rest.dataset.tier = T.tier;
          T.a = el('span', 'dive-pts'); T.b = el('span', 'dive-deeper'); s.append(T.a, T.b); T.head = title('dive-name', W.tiers[T.tier][1]);
          by.append(el('p', 'dive-answer', T.name)); if (T.typed) { const [a, z] = W.typed.split('{a}'), p = el('p', 'dive-typed'); p.append(a, el('span', '', T.typed), z); by.append(p); } by.append(T.head, s); took.append(eye.e, by); main.append(top, took);
          T.ladder = ladder(); rest.append(T.ladder); T.rungs = [...T.ladder.querySelectorAll('li')]; T.parts = [T.head, s, T.said, T.next];
        } else { main.append(top, title('dive-miss', T.title)); T.parts = [T.next]; }
        rest.append(T.said, acts(T.next)); out.push(main, rest);
      } else if (how === 'end') {
        const z = W.zones[lastFit(W.zones, depth)], list = el('ol', 'dive-list'), rec = ended.record;
        run.forEach((a, i) => {
          const li = el('li', a.p ? '' : 'is-none'), b = el('button', 'dive-go'); b.type = 'button'; b.addEventListener('click', () => all(i));
          const k = pic('dive-hole'); hole(k, a.p ? a.tier : 'none'); b.append(k.e, el('span', 'dive-of', W.short[asks[i]]), ' ', el('span', 'dive-said', a.p ? a.name : W.none), ' ');
          const w = el('span', 'dive-worth', String(a.p)), g = el('span', 'dive-got');
          if (a.p) { li.dataset.tier = a.tier; g.append(el('span', 'dive-in', W.tiers[a.tier][1]), ' ', w); b.append(g); } else b.append(w);
          li.append(b); list.appendChild(li);
        });
        out.push(title('dive-depth', fill(W.end, { m: num(depth) })), el('p', 'dive-line', z[1]), big.e, list);
        const sum = run.reduce((v, a) => v + a.p, 0);
        if (sum) { const p = el('p', 'dive-best' + (rec ? ' is-record' : '')); p.append(el('span', 'dive-total', fill(depth < N.FLOOR ? W.total : W.sum, { n: num(sum), m: N.PER })), el('span', '', rec ? W.record : fill(W.best, { m: num(best) }))); out.push(p); }
        else if (best) out.push(el('p', 'dive-best', fill(W.best, { m: num(best) })));
        const see = button('dive-see', W.all, () => all(0)), k = pic('dive-hole'); hole(k, KRILLION); see.prepend(k.e);
        out.push(acts(see, button('btn--go', W.again, () => begin()), button('', W.look, () => shut()), button('', W.home, () => up())));
      } else if (how === 'all') out.push(...book());
      fx.turn(); win.replaceChildren(fx.e, ...out);
      win.scrollTop = 0;
    }
    /** the ladder: the shaft with the weight on its line, and the six tiers beside it, from the surface down */
    function ladder() {
      const d = el('div', 'dive-steps'), o = el('ol', 'dive-ladder'); o.setAttribute('aria-label', W.ladder);
      W.tiers.forEach((a, i) => { const li = el('li'); li.dataset.tier = i; li.append(el('span', 'dive-in', a[1]), ' ', el('span', 'dive-worth', String(a[0]))); o.appendChild(li); });
      d.append(line.e, o); return d;
    }

    /** show the face that is up: it comes up out of the water */
    const cold = Object.keys(W.asks), warm = () => { if (cold.length) { N.game.list(cold.pop()); setTimeout(warm, 60); } };      // the lists are read while the first page is, one at a time
    function raise(quiet) {
      if (cold.length) setTimeout(warm, 400);
      open = true; win.hidden = false; corner.hidden = true;
      api.look(false);
      place(); paint(true);
      win.classList.toggle('is-calm', !!doc.querySelector('.note:not([hidden])'));        // the shelf's own note is up: rising, the window would push it out of its place
      win.classList.remove('pop'); void win.offsetWidth; if (!quiet) win.classList.add('pop');
      if (!quiet) { shownAt = performance.now(); if (mode !== 'all') for (let i = 0; i < 16; i++) fx.bubble(rnd(4, fx.w - 4), fx.h * rnd(0.3, 1.1), i % 4, { vy: -rnd(50, 110), wait: rnd(0, 0.25) }); }
      if (!quiet && mode === 'start') say(W.title + ' ' + W.line + ' ' + W.need);
    }
    /** close it, whatever it shows: he may look around, and the corner leads back */
    function shut(silent) {
      if (!open) return;
      const had = win.contains(doc.activeElement) || doc.activeElement === doc.body;
      if (mode === 'told' && !told.done) hurry();
      open = false; win.hidden = true; wait = 0; fx.clear();
      cornerWord.textContent = mode === 'start' ? (played ? W.again : W.start) : mode === 'end' ? W.again : fill(W.count, { n: Math.min(7, n + 1) });
      lamp(false);
      corner.hidden = false; api.face(null); api.look(true);
      if (had) focus(corner);
      if (!silent) api.play('ui.close');
    }
    /** the corner: back to where it was */
    function back() {
      if (mode === 'start' && !played) { api.play('ui.open'); raise(); focus(win.querySelector('.btn--go')); return; }
      if (mode === 'start' || mode === 'end') { begin(); return; }
      if (Math.abs(api.at() - depth) > 1 && !api.busy()) api.sink(depth);        // he has been about: down (or up) to where he was
      raise(); api.play('ui.open');
      if (mode === 'ask') { focus(field); thinkIn = 0.01; } else focus(told.next);
    }
    function up() { const o = Object.assign({ place: null }, (V6.journeyOut || {}).pond || { view: 'home' }); if (V6.leave) V6.leave(o); else V6.go(o); }

    /* ---------------------------------------------------------- the seven of it */
    function begin() {
      asks = draw(); run = []; n = 0; depth = 0; played = true; told = ended = null;
      ask();
      if (api.at() > 1) api.again(() => {});
    }
    function ask() {
      left = N.CLOCK; B.length = 0; told = null;
      face('ask'); raise();
      thinkIn = 0.01;
      focus(field);
    }
    function next() {
      if (!told || !told.done) return;
      api.hurry(); n++;
      if (n < asks.length) { api.play('ui.page'); ask(); return; }
      n--; finish();
    }
    /** any key: first what is still to come, then on */
    function onward() { if (!told) return; if (!told.done) { if (told.t > 0.2) hurry(); } else next(); }
    function tell(text, m) {
      if (typeof text === 'string') { msg.replaceChildren(el('p', '', text)); say(text); } else msg.replaceChildren(...text);
      msg.hidden = false; msg.style.minHeight = '';
      win.classList.add('has-msg'); win.classList.toggle('has-ask', !!m); win.classList.remove('is-no'); void form.offsetWidth; if (!m) win.classList.add('is-no');
      place(); focus(field); if (!m) field.select();
    }
    /** "Did you mean Vomer?" The clock waits. Enter takes it (of two the first), and so does Sink; to type on is no */
    function ask2(L, late) {
      const p = el('p', 'dive-mean'), two = L.length > 1, parts = (two ? W.either : W.mean).split(/\{[ab]\}/);
      parts.forEach((t, i) => { p.append(t); if (i < L.length) { const b = button('dive-yes', L[i].name, () => right(L[i], field.value)); p.append(b); } });
      asked = { text: field.value, L, late }; api.play('dive.ask');
      tell([p, el('p', 'dive-hint', two ? W.enters : W.enter)], true); say(p.textContent + ' ' + (two ? W.enters : W.enter));
    }
    function answer(late) {
      if (mode !== 'ask' || !open) return false;
      const k = asks[n], text = field.value;
      if (asked && asked.text === text) { if (!late) right(asked.L[0], text); return true; }
      let m = match(k, text), by = text; if (!(m && m.name) && meant) { const q = match(k, meant); if (q && q.name) { m = q; by = meant; } }
      if (m && m.name) { right(m, by); return true; }
      if (m && m.empty) { if (!late) tell(W.empty); return false; }
      if (!m) { let L = maybe(k, text); if (!L.length && meant) L = maybe(k, meant); if (L.length) { ask2(L, late); return true; } }
      if (late) return false;
      api.play('dive.unknown'); api.face('miss'); thinkIn = 1.1;
      tell(m && m.reply && W.replies[m.reply] || W.unknown);
      return false;
    }
    /** what he typed, when it was not the name itself: a slip, or another word for it */
    const shown = (m, text) => { const a = fold(text), b = fold(m.name); return m.how === 'plural' || !a || (' ' + a + ' ').includes(' ' + b + ' ') || (' ' + b + ' ').includes(' ' + a + ' ') || tight(a) === tight(b) ? '' : text.trim().slice(0, 60); };
    function right(m, text) {
      const was = depth, q = m.tier; depth = deeper(was, m.p); run[n] = { p: m.p, name: m.name, tier: q }; asked = null;
      told = { p: m.p, tier: q, m: depth - was, name: m.name, typed: shown(m, text), line: W.tiers[q][2], from: api.at(), to: depth, floor: depth >= N.FLOOR && was >= N.FLOOR, t: 0, at: -1, y: 0, hit: 0, landed: false, seen: 0, done: false };
      show(); if (!V6.motion) hurry();
      say(W.tiers[q][1] + '. ' + m.name + '. ' + fill(W.points, { n: m.p }) + '. ' + (told.m ? fill(W.sinks, { m: num(told.m) }) + '. ' : W.zones[W.zones.length - 1][1] + ' ') + told.line);
    }
    function none(why) {
      if (mode !== 'ask') return;
      const late = why === 'late', T = V6.stage.T || 2, from = late || !skip.isConnected ? spot(air.e.isConnected ? air.e : win, 0.8, 0) : spot(skip, 0.5, 0); run[n] = { p: 0, name: '', why };
      told = { p: 0, m: 0, title: late ? W.late : W.skipped, line: late ? W.lateLine : W.skippedLine, t: 0, hit: 0, landed: true, seen: 0, done: false };
      if (late) { api.play('dive.late'); api.face('miss'); } else { api.play('dive.skip'); api.face(null); }
      show(); if (!V6.motion) hurry();
      fx.bubble(from.x, Math.min(from.y, fx.h + 6), 3, { vy: -34 }); for (let i = 0; i < (late ? 14 : 5); i++) fx.bubble(from.x + rnd(-5, 5), Math.min(from.y, fx.h) + rnd(4, 14), i % 3, { wait: rnd(0, late ? 0.7 : 0.3) });
      if (late) say(told.title + '. ' + told.line);
    }
    function show() {
      face('told'); told.parts.forEach(e => e.classList.add('is-wait')); told.eye = told.p ? 'none' : null; raise(true); focus(win);
      if (told.p && V6.motion) api.play('dive.drop');
    }
    /* the weight goes down the line, faster and faster, and each step it passes lights up. It stops at its own: the line jumps, the
       submarine goes after it, and the rest is there one after the other. FALL: the wait, a part for every answer, a part for each tier */
    const FALL = [0.1, 0.17, 0.066], SHOWN = [0, 0.02, 0.2, 0.44], MISS = [0.2];
    function fall(T) {
      const step = W.tiers.length, h = sized ? sized.step : 11, y1 = T.tier * h + (h >> 1), D = FALL[1] + FALL[2] * T.tier, u = V6.clamp((T.t - FALL[0]) / D, 0, 1);
      T.y = -6 + (y1 + 6) * Math.pow(u, 1.55);
      let at = -1; for (let i = 0; i < step; i++) if (T.y >= i * h + (h >> 1) - 1) at = i; at = Math.min(at, T.tier);
      while (T.at < at) { T.at++; T.rungs[T.at].classList.add('is-lit'); if (T.at < T.tier) api.play('dive.step', { n: T.at }); }
      if (u >= 1) hit(T);
    }
    function hit(T) {
      if (T.hit) return; T.hit = Math.max(0.001, T.t); T.y = null; T.eye = T.tier; beat = -1;
      while (T.at < T.tier) { T.at++; T.rungs[T.at].classList.add('is-lit'); } T.rungs[T.tier].classList.add('is-at'); T.rungs[T.tier].setAttribute('aria-current', 'true');
      api.play('dive.right', { p: T.p }); api.face(T.tier > 3 ? 'great' : T.tier > 1 ? 'good' : null);
      const s = api.sink(T.to, () => { if (told === T) { T.landed = true; if (win.classList.contains('is-strip')) whole(); } }); if (!s) T.landed = true;
      if (V6.motion) { api.lurch(0.5 + T.tier * 0.12); const e = line.e.getClientRects().length ? spot(line.e, 0.4, (T.tier + 0.5) / W.tiers.length) : { x: fx.w / 2, y: fx.h / 2 }; fx.show(T.tier, e.x, e.y); if (T.tier === KRILLION) api.swarm(); }
    }
    function reveal(T) { const e = T.parts[T.seen++]; e.classList.remove('is-wait'); e.classList.add('is-in'); if (T.seen < T.parts.length) return; T.done = true; const a = doc.activeElement; if (open && (a === doc.body || win.contains(a))) focus(T.next); }
    /** all of it, now */
    function hurry() { const T = told; if (!T || T.done) return; if (T.p) hit(T); while (!T.done) reveal(T); T.t = Math.max(T.t, T.hit + 1); if (win.classList.contains('is-strip')) whole(); paint(true); }
    function whole() { win.classList.remove('is-strip'); if (told) told.whole = true; if (open) { place(); paint(true); } }
    function finish() {
      const old = best, record = depth > 0 && depth > old; if (depth > best) { best = depth; store.set(best); }
      told = null; ended = { record }; api.play('dive.end', { m: depth }); api.face(depth >= 4000 ? 'great' : 'wave');
      face('end'); raise(); focus(win.querySelector('h2'));
      say(fill(W.end, { m: num(depth) }) + '. ' + W.zones[lastFit(W.zones, depth)][1]);
    }

    /* ------------------------------------------------------- all the answers
       The ten prompts at the side (in a small window as portholes in a row), the seven of this dive first, then the ones that were
       not in it. Of the one that is open: what he said, a box to find a name in, the tiers with a key each, and the names, the
       rarest first; a tier of many names has a part for each letter. A list is built when it is opened. The longest has five thousand
       names, so what is out of sight is not laid out, only counted (dive.css, .dive-part): it opens and scrolls like the short ones */
    const A = {};                                                  // what is on the page: ids, the page that is open, its parts
    function all(i) { if (mode === 'end') { A.from = i; A.at = i; face('all'); api.play('ui.open'); raise(); turnTo(i); focus(A.tabs[i]); } }
    function leave() { api.play('ui.close'); face('end'); shownAt = 0; raise(true); focus(win.querySelector('.dive-see')); }
    function arrow(d) { const p = pic('dive-arrow'), g = p.fit(5, 9); g.clear(0); for (let j = 0; j < 5; j++) g.vl(d < 0 ? j : 4 - j, 4 - j, j * 2 + 1, P.white); p.show(); return p.e; }
    function book() {
      A.ids = asks.concat(Object.keys(W.asks).filter(k => !asks.includes(k) && read(k).all.length)); A.tabs = [];
      const head = el('div', 'dive-head'), tabs = el('div', 'dive-tabs'), pane = A.pane = el('div', 'dive-pane'); head.append(title('dive-title', W.all), button('', W.back, () => leave()));
      tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', W.tabs); pane.setAttribute('role', 'tabpanel'); pane.id = id + '-p';
      A.ids.forEach((k, i) => {
        if (i === asks.length) { const s = el('p', 'dive-spare', W.spare); s.setAttribute('role', 'presentation'); tabs.append(s); }
        const b = el('button', 'dive-tab'), p = pic('dive-hole'), f = pic('dive-face'), a = run[i]; badge(f, k); b.type = 'button'; hole(p, i < asks.length ? (a.p ? a.tier : 'none') : null);
        b.append(f.e, p.e, el('span', '', W.short[k])); b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', pane.id); b.id = id + '-t' + i; b.title = W.short[k];
        b.addEventListener('click', () => { api.play('ui.page'); turnTo(i); }); tabs.append(b); A.tabs.push(b);
      });
      const nod = el('p', 'dive-nod'), [a, z] = W.nod.split('{a}'), link = el('a', '', 'krillion.io'); Object.assign(link, { href: 'https://krillion.io/', target: '_blank', rel: 'noopener noreferrer' }); nod.append(a, link, z);
      A.nod = nod; return [head, tabs, pane, nod];
    }
    const sorted = {}, filed = {}, AZ = new Intl.Collator('en'), PART = 60;      // more names than this in a tier, and they are parted by letter
    const OF = /^(?:St\.|[Vv][ao]n|[Dd](?:e|i|a|u|el|al|ella|es)|[Ll]a|ten)$/;
    /** what somebody is filed under. Of the ends of the name the shortest one that people say by itself (it is among the spellings): Beethoven, but Vaughan
        Williams. A player's St., Van, or De belongs to the last name. Jr. and II do not, and Hildegard of Bingen has none */
    function last(k, L, e) {
      const w = e.name.replace(/ (?:Jr\.|Sr\.|I+)$/, '').split(' '), n = w.length, of = w.findIndex((x, i) => i > 0 && i < n - 1 && OF.test(x));
      if (n < 3) return w[n - 1]; if (w.some(x => /^(?:of|the|and)$/.test(x))) return e.name;
      if (of > 0 && k !== 'composer') return w.slice(of).join(' ');
      for (let i = n - 1; i > 0; i--) if (e.keys.includes(fold(w.slice(i).join(' ')))) return i < n - 1 && L.first.has(w[i]) ? w[n - 1] : w.slice(i).join(' ');
      return w.slice(of > 0 ? of : n - 1).join(' ');
    }
    /** the words a prompt's answers are sorted by */
    function files(k) { if (!filed[k]) { const L = read(k); if (L.people) L.first = new Set(L.all.map(e => e.name.split(' ')[0])); filed[k] = new Map(L.all.map(e => [e, L.people ? last(k, L, e) + ' ' + e.name : e.name])); } return filed[k]; }
    const initial = (k, e) => { const c = fold(files(k).get(e))[0] || ''; return /[a-z]/.test(c) ? c.toUpperCase() : '#'; };
    /** the answers of a prompt by tier, each tier from A to Z; people by their last name */
    function shelf(k) { if (!sorted[k]) { const key = files(k); sorted[k] = W.tiers.map((t, q) => read(k).all.filter(e => e.tier === q).sort((a, b) => AZ.compare(key.get(a), key.get(b)))); } return sorted[k]; }
    function turnTo(i) {
      const k = A.ids[i], mine = run[i] && run[i].p ? run[i] : null, S = shelf(k), pane = A.pane; A.at = i;
      A.tabs.forEach((b, j) => { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; });
      pane.setAttribute('aria-labelledby', A.tabs[i].id);
      const prev = button('dive-turn', '', () => step(-1)), nxt = button('dive-turn', '', () => step(1)); prev.append(arrow(-1)); nxt.append(arrow(1)); prev.setAttribute('aria-label', W.before); nxt.setAttribute('aria-label', W.next);
      const bar = el('div', 'dive-bar'), h = el('h3', 'dive-ask', W.asks[k]), turns = el('div', 'dive-turns'); turns.append(prev, nxt); bar.append(h, turns);
      const yours = el('p', 'dive-yours');
      if (mine) { const [a, z] = W.said.split('{a}'), b = el('button', 'dive-link', mine.name); b.type = 'button'; b.dataset.tier = mine.tier; b.addEventListener('click', () => { if (A.find.value) { A.find.value = ''; sift(); } reach(A.own); }); yours.append(a, b, z); }
      else yours.textContent = i >= asks.length ? W.undrawn : run[i] && run[i].why === 'late' ? W.ranOut : W.passed;
      /* find a name, or go to a tier */
      const find = A.find = el('input', 'dive-field dive-find'); Object.assign(find, { type: 'search', placeholder: W.find, spellcheck: false, autocomplete: 'off', maxLength: 60 }); find.setAttribute('aria-label', W.find); find.setAttribute('autocapitalize', 'off'); find.setAttribute('autocorrect', 'off'); find.setAttribute('enterkeyhint', 'search');
      find.addEventListener('input', () => { cancelAnimationFrame(A.raf); A.raf = requestAnimationFrame(sift); });
      const tools = el('div', 'dive-tools'), jump = el('div', 'dive-jump'), scroll = A.scroll = el('div', 'dive-scroll'); scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', W.all);
      A.items = []; A.parts = []; A.own = null; A.goal = null;
      for (const w of ['wheel', 'touchstart', 'pointerdown', 'keydown']) scroll.addEventListener(w, () => { A.goal = null; }, { passive: true });
      for (let q = W.tiers.length - 1; q >= 0; q--) {
        if (!S[q].length) continue;
        const sec = el('section', 'dive-sec'), hd = el('h4'), p = pic('dive-hole'), many = S[q].length > PART, parts = []; sec.dataset.tier = q; hole(p, q); let part = null, list = null, at = null, count = 0;
        hd.append(p.e, el('span', 'dive-in', W.tiers[q][1]), el('span', 'dive-worth', fill(W.each, { n: W.tiers[q][0] }))); if (S[q].length > 1) hd.append(el('span', 'dive-many', fill(W.many, { n: num(S[q].length) })));
        const gem = q === KRILLION ? new Map(gems(k)) : null;
        for (const e of S[q]) {
          const c = many ? initial(k, e) : ''; if (c !== at) { if (part) part.style.setProperty('--n', count); at = c; count = 0; part = el('div', 'dive-part'); list = el('ul', 'dive-names' + (gem ? ' is-gem' : '')); if (many) part.append(el('h5', '', c)); part.append(list); parts.push(part); }
          const li = el('li'); li.append(el('span', '', e.name)); const it = { e, li, sec, part, also: null }; count++;
          if (mine && e.name === mine.name) { li.className = 'is-mine'; li.append(' ', el('span', 'dive-mine', W.mine)); A.own = li; }
          if (gem && gem.get(e.name)) li.append(el('span', 'dive-gem', gem.get(e.name)));
          list.append(li); A.items.push(it);
        }
        if (part) part.style.setProperty('--n', count); sec.append(hd, ...parts); scroll.append(sec); A.parts.push(sec);
        const j = el('button', 'dive-to'), jp = pic('dive-hole'); j.type = 'button'; hole(jp, q); j.append(jp.e, el('span', 'dive-in', W.tiers[q][1]), el('span', 'dive-of-it', num(S[q].length))); j.setAttribute('aria-label', W.tiers[q][1] + ', ' + num(S[q].length)); j.title = W.tiers[q][1]; j.addEventListener('click', () => { if (A.find.value) { A.find.value = ''; sift(); } reach(sec, true); }); jump.append(j);
      }
      A.none = el('p', 'dive-lost'); A.none.hidden = true; scroll.append(A.none);
      tools.append(find, jump); pane.replaceChildren(bar, yours, tools, scroll); columns();
    }
    /** how many names stand side by side: the part of a list that is out of sight is reckoned with it */
    function columns() { if (A.scroll && A.scroll.isConnected) A.scroll.style.setProperty('--cols', Math.max(1, Math.floor((A.scroll.clientWidth / (V6.stage.T || 2) - 3) / 91))); }
    const step = d => { const i = (A.at + d + A.ids.length) % A.ids.length; api.play('ui.page'); turnTo(i); focus(A.tabs[i]); };
    /** bring something of the list into sight: a tier to the top, a name to the middle. What was out of sight is only as long as it
        was thought to be (.dive-part), so it looks again when it is there */
    function reach(e, toTop) {
      if (!e) return; const s = A.scroll; A.goal = e;
      const aim = () => { const r = e.getBoundingClientRect(), a = s.getBoundingClientRect(); return V6.clamp(Math.round(s.scrollTop + r.top - a.top - (toTop ? 0 : (a.height - r.height) / 2)), 0, s.scrollHeight - s.clientHeight); };
      const y = aim(), fix = n => { if (A.goal !== e) return; const z = aim(); if (Math.abs(z - s.scrollTop) > 2) s.scrollTop = z; if (n) requestAnimationFrame(() => fix(n - 1)); };
      if (V6.motion && Math.abs(y - s.scrollTop) < 1200) { s.scrollTo({ top: y, behavior: 'smooth' }); setTimeout(() => fix(3), 520); } else { s.scrollTop = y; fix(6); }
      if (!toTop) { e.classList.remove('is-seen'); void e.offsetWidth; e.classList.add('is-seen'); }
    }
    /** only the names with that in them, or the ones that are also called that; a slip is forgiven here too */
    function sift() {
      const k = A.ids[A.at], raw = A.find.value, s = fold(raw), t = tight(s), seen = new Set(); let near = null;
      const has = e => { if (!t) return ''; const n = e.keys[0]; if (n.includes(s) || tight(n).includes(t)) return ''; const i = e.keys.findIndex(q => (' ' + q).includes(' ' + s)); return i < 0 ? null : e.keys[i]; };
      /* worth a word only when it is another name: The Great One, and not gretsky */
      const other = (h, n) => { const q = tight(h), w = n.split(' '); return w.every((x, i) => { const z = tight(w.slice(i).join(' ')); return heard(q) !== heard(z) && cost(q, z, 99) > Math.max(q.length, z.length) * 0.35; }); };
      const some = !t || A.items.some(it => has(it.e) !== null);
      if (!some) { const m = match(k, raw); near = new Set(m && m.name ? [m.name] : maybe(k, raw).map(e => e.name)); }
      for (const it of A.items) {
        const h = near ? (near.has(it.e.name) ? '' : null) : has(it.e), ok = h !== null; if (it.li.hidden === ok) it.li.hidden = !ok; if (ok) { seen.add(it.sec); seen.add(it.part); }
        const tell = ok && h && other(h, it.e.keys[0]); if (tell) { if (!it.also) { it.also = el('span', 'dive-also'); it.li.firstChild.after(' ', it.also); } it.also.textContent = '(' + h + ')'; } if (it.also) it.also.hidden = !tell;
      }
      A.goal = null; A.scroll.classList.toggle('is-found', !!t); for (const p of A.scroll.querySelectorAll('.dive-part')) p.hidden = !seen.has(p);
      let top = true; for (const p of A.parts) { p.hidden = !seen.has(p); p.classList.toggle('is-first', top && !p.hidden); if (!p.hidden) top = false; }
      A.none.hidden = seen.size > 0; A.none.textContent = seen.size ? '' : W.nowhere; A.scroll.scrollTop = 0;
    }
    /** the keys of that page */
    function browse(e) {
      const at = doc.activeElement, inBox = at === A.find, tab = A.tabs.indexOf(at), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (tab >= 0 && d) { e.preventDefault(); step(d); return; }
      if (tab >= 0 && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); const i = e.key === 'Home' ? 0 : A.ids.length - 1; turnTo(i); focus(A.tabs[i]); return; }
      if (inBox && (e.key === 'ArrowDown' || e.key === 'Enter')) { e.preventDefault(); focus(A.scroll); return; }
      if (!inBox && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); step(d); return; }
      if (!inBox && at !== A.scroll && (e.key === 'PageDown' || e.key === 'PageUp')) { e.preventDefault(); A.scroll.scrollTop += (e.key === 'PageDown' ? 0.9 : -0.9) * A.scroll.clientHeight; }
      if (!inBox && e.key.length === 1 && /\p{L}/u.test(e.key)) focus(A.find);                // a letter starts a search, and lands in the box
    }

    /* ------------------------------------------------------- what moves in it */
    function paint(now) {
      if (!open) return;
      if (mode === 'ask' || mode === 'told') { const fresh = mode === 'told' && told.p && told.hit && told.t - told.hit < 0.5 ? n : -1, seen = mode === 'told' && told.p && !told.hit ? run.slice(0, n) : run, key = mode + n + ',' + seen.length + ',' + fresh; if (now || key !== view) { view = key; marks(row, seen, seen.length === n ? n : -1, 4, 2, 7, 0, fresh); } }
      if (mode === 'ask' && sized) {
        const low = left <= 5, dx = low && V6.motion && left > 0 && !asked && !api.busy() ? (left < 2 || Math.ceil(left) - left < 0.4 ? (Math.floor(V6.t * 26) & 1 ? 1 : -1) : 0) : 0; if (dx !== quake || now) { quake = dx; air.e.style.transform = dx ? 'translateX(calc(var(--t) * ' + dx + '))' : ''; }
        if (slim) tube(air, sized.tube, left / N.CLOCK, Math.ceil(left), low, V6.t); else tank(air, sized.air, left / N.CLOCK, Math.ceil(left), low, V6.t, B);
      }
      if (mode === 'told' && told.p) {
        const T = told, b0 = V6.motion ? Math.floor(V6.t * 8) : 0;
        if (now || b0 !== beat) { beat = b0; const g = eye.fit(VR * 2 + 1, VR * 2 + 2); g.clear(0); scene(g, VR, VR, T.eye, V6.t); eye.show(); }
        const age = T.hit ? T.t - T.hit : 0, end = T.hit && age > 0.7; if (sized && (now || !end || !T.still)) { T.still = !!end; const h = sized.step, rest = T.tier * h + (h >> 1); shaft(line, W.tiers.length, h, T.hit ? rest + (V6.motion && age < 0.2 ? (age < 0.05 ? 2 : age < 0.1 ? 1 : age < 0.15 ? -1 : 0) : 0) : T.y, T.at, !!T.hit, V6.motion && T.hit ? Math.max(0, 2.4 - age * 4) : 0); }
        const a = fill(W.points, { n: Math.round(T.p * (V6.motion ? V6.clamp(age / 0.4, 0, 1) : 1)) }), k = T.landed || T.to === T.from ? 1 : V6.clamp((api.at() - T.from) / (T.to - T.from), 0, 1), b = T.floor ? W.zones[W.zones.length - 1][1] : fill(W.sinks, { m: num(T.m * k) });
        if (T.a.textContent !== a) T.a.textContent = a; if (T.b.textContent !== b) T.b.textContent = b;
      }
      if (mode === 'end') { const at = V6.motion ? Math.floor((performance.now() - shownAt - 260) / 110) : 7, key = 'end' + V6.clamp(at, 0, 7); if (now || key !== view) { if (view !== key && at > 0 && at <= 7 && V6.motion && !now) api.play('dive.step', { n: run[at - 1] && run[at - 1].p ? run[at - 1].tier : 0 }); view = key; marks(big, run, -1, 7, Math.max(2, Math.min(22, sized ? Math.floor((sized.in - 105) / 6) : 6)), at, 3); } }
    }
    function frame(t, dt) {
      if (!on) return;
      if (wait > 0 && (wait -= dt) <= 0) { wait = 0; face('start'); raise(); api.play('ui.open'); arrive(); }
      if (!open) return;
      part();
      if (seen() !== sel.key) place();                                            // a keyboard came up, or went
      if (thinkIn > 0 && !api.busy() && (thinkIn -= dt) <= 0) { thinkIn = 0; if (mode === 'ask') api.face('think'); }
      if (mode === 'ask' && !asked && !api.busy() && !doc.hidden && dt > 0) {
        const was = Math.ceil(left); left = Math.max(0, left - dt); const is = Math.ceil(left);
        if (is !== was) {
          if (V6.motion) { B.push({ t: 0, s: is, r: is & 1 }); if (air.e.isConnected) { const p = spot(air.e, slim ? left / N.CLOCK * (1 - DIAL / sized.tube) : 1, 0); fx.bubble(p.x - (slim ? 0 : 29), p.y + 2, is & 1); if (is <= 5) for (let i = 0; i < 3; i++) fx.bubble(p.x - (slim ? 0 : 29) + rnd(-3, 3), p.y + rnd(2, 7), 0, { wait: rnd(0, 0.3) }); } }
          if (is > 0 && is <= 5) api.play('dive.tick', { n: is }); if (is === 10 || is === 5) say(fill(W.left, { n: is }));
        }
        if (left <= 0 && !answer(true)) { none('late'); return; }
      }
      for (let i = B.length - 1; i >= 0; i--) if ((B[i].t += dt) > 0.9) B.splice(i, 1);
      if (mode === 'told' && !told.done) {
        const T = told; T.t += dt; if (T.p && !T.hit) fall(T);
        if (!T.p || T.hit) { const D = T.p ? SHOWN : MISS; while (!T.done && T.t - T.hit >= D[T.seen]) reveal(T); }
      } else if (mode === 'told') told.t += dt;
      if (mode === 'told' && win.classList.contains('is-strip') && told.hit && told.t - told.hit > 0.8) whole();
      if (V6.motion) fx.frame(dt, t);
      paint();
    }
    /** the first focus: the key that starts it, for anyone who came by a key; nothing is taken from the bar above */
    function arrive() {
      const a = doc.activeElement;
      if (a && a.classList.contains('trip-title')) focus(win.querySelector('.btn--go'));
    }

    /* ------------------------------------------------------------ where it stands */
    const seen = () => { const v = window.visualViewport; return v ? Math.round(v.height) + ',' + Math.round(v.offsetTop) + ',' + Math.round(v.scale * 20) : ''; };
    /** the row he hangs in at a depth */
    function rowAt(m) { const s = N._scene && N._scene(), r = N.y(m); return s && s.lo ? s.subY(r) - s.topFor(r) : lo.top + lo.fh * 0.42; }
    /** where there is room for it, best first: beside him where he will hang; in a narrow frame under him, or over him near the floor. The page
        with all the answers wants more: the whole frame, where beside him is not enough. high: over the header too (dive.css hides it), when a
        keyboard has left no other room. whole: the frame, him and all */
    function rooms(high, whole) {
      const px = lo.px, T = V6.stage.T || 2, v = window.visualViewport, z = v && v.scale > 1.05, vt = v && !z ? v.offsetTop : 0, vb = vt + (v && !z ? v.height : innerHeight), kb = innerHeight - (vb - vt) > 90;
      const note = mode === 'start' && lo.tall && doc.querySelector('.note:not([hidden]) .note-in'), nb = note ? note.getBoundingClientRect().top - 10 : 1e9;      // the shelf's own note is up: over it
      const y0 = Math.max(high ? 0 : lo.top * px, vt) + 2, y1 = Math.min((lo.H - 4) * px, vb - 8, nb), x0 = 8, x1 = Math.min(lo.W * px, doc.documentElement.clientWidth || innerWidth) - 8, F = api.free(), full = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, kb };
      if (mode === 'all') { const w = (lo.tall ? 0 : lo.W - F.x) * px - x0; return [w >= 300 * T ? Object.assign(full, { w }) : full]; }
      if (whole) return [full];
      if (!lo.tall) {
        const x = (F.over ? lo.mx - 27 : lo.W - F.x) * px;
        if (kb && rowAt(depth) * px > y1 - 10) return [Object.assign(full, { strip: true })];      // the keyboard lies over him: the whole strip above it
        if (x - x0 < 240) return [Object.assign(full, { broad: mode === 'end' })]; const side = { x: x0, y: y0, w: x - x0, h: y1 - y0, kb };
        return mode === 'end' && y1 - y0 < 200 * T ? [side, Object.assign(full, { broad: true })] : [side];      // the end has a line for every prompt: in a low window it may be wide, and lie over him
      }
      const him = rowAt(depth), under = Math.max((him + 22) * px, y0), over = Math.min((him - 23) * px, y1);
      return [{ x: x0, y: under, w: x1 - x0, h: y1 - under, kb, want: F.y * px, clear: Math.ceil((him + 35) * px) }, { x: x0, y: y0, w: x1 - x0, h: over - y0, kb }].filter((r, i, a) => r.h > 60);
    }
    function place() {
      if (!lo || !open) return;
      sel.key = seen();
      const T = V6.stage.T || 2, d = V6.stage.dpr || 1, snap = v => Math.round(v * d) / d, put = (x, y) => { win.style.left = snap(x) + 'px'; win.style.top = snap(y) + 'px'; };
      let R = rooms(), over = false; if (!R.length) R.push({ x: 8, y: lo.top * lo.px, w: lo.W * lo.px - 16, h: lo.fh * lo.px });
      let r = null, h = 0;
      win.style.maxHeight = 'none'; win.style.height = ''; win.classList.remove('is-strip');
      if (mode === 'all') {
        r = R[0]; if (r.kb && r.h < 110 * T) { r = rooms(true)[0]; over = true; } const w = Math.floor(Math.min(r.w, 344 * T) / T) * T; h = Math.floor(Math.min(r.h, 340 * T) / T) * T; size(r, w, T, 0);
        win.classList.toggle('is-two', w >= 268 * T); win.classList.toggle('is-tight', h < 230 * T); win.classList.toggle('is-small', w < 230 * T); win.classList.toggle('is-tighter', h < 190 * T); win.classList.toggle('is-bare', h < 90 * T || over); win.classList.toggle('is-over', over);
        win.style.height = h + 'px'; put(r.x + (r.w - w) / 2, r.y + (r.h - h) / 2); win.classList.toggle('is-low', r.y < (lo.top + 34) * lo.px && !lo.tall); fit(w, h, T); columns(); return;
      }
      /* closer and closer, until it is whole somewhere. The plate with his depth stays in view, whatever else has to go; only a keyboard may leave no
         room for it, and then the window goes over the plate, and last over the header */
      const kb = R[0].kb, high = kb ? rooms(true) : [], tries = mode === 'told' ? [[0, R, 1], [1, R, 1], [2, R, 1], [3, R, 1]] : kb ? [[0, R, 1], [1, R, 1], [2, R, 1], [0, R], [1, R], [2, R]] : [[0, R], [1, R], [2, R]];
      if (mode !== 'told') tries.push([3, R]); if (high.length) tries.push([1, high], [2, high], [3, high]); if (mode === 'told') tries.push([4, R]); if (mode === 'end') { tries.push([3.5, R]); if (lo.tall) { const whole = rooms(false, true); for (const i of [0, 1, 2, 3, 3.5]) tries.push([i, whole]); } }      // on a small phone the end is over him, and whole tries.push([4, high.length ? high : R]);
      const measure = (q, tight) => {
        const small = q.w < 390 || q.h < 420 || q.kb, w = Math.floor(Math.min(q.w, (q.strip ? 330 : q.broad ? 290 : small ? 200 : mode === 'end' ? 270 : 240) * T) / T) * T;
        win.classList.toggle('is-small', small); if (mode === 'ask') seatSkip(tight > 1); size(q, w, T, tight); return win.offsetHeight;
      };
      for (const [tight, at, clear] of tries) {
        R = at; over = at === high;
        for (const q of R) {
          h = measure(q, tight);
          if (h + T <= q.h - (clear && q.clear > q.y ? q.clear - q.y : 0)) { r = q; break; }
        }
        if (r) break;
      }
      if (!r) {                                                                  // it fits nowhere whole: the roomiest place, and it scrolls
        r = R.reduce((a, b) => (b.h > a.h || b.broad ? b : a)); measure(r, 4); h = Math.floor(r.h / T) * T; win.style.maxHeight = h + 'px';
      }
      win.classList.remove('is-two'); win.classList.toggle('is-over', over);
      const nominal = Math.max(h, Math.min(r.h, (mode === 'ask' || mode === 'told' ? 250 : 170) * T));                // a prompt and what it was worth begin at the same height
      const w = win.offsetWidth, x = r.x + (r.w - w) / 2;
      let y = r.kb ? r.y + r.h - h : r.want ? Math.min(Math.max(r.y, r.want), r.y + r.h - h) : r.y + (r.h - (lo.tall ? h : nominal)) / 2;
      /* near the floor of a narrow frame its place is over him, where he still is: first only the answer, at the top, until he has gone down from there */
      if (lo.tall && mode === 'told' && told.p && !told.landed && !told.whole && V6.motion) { const him = rowAt(N.m(N.y(Math.max(0, told.from)))); if (y < (him + 40) * lo.px && y + h > (him - 24) * lo.px) { win.classList.add('is-strip'); h = win.offsetHeight; y = r.y; } }
      put(x, y);
      win.classList.toggle('is-low', !lo.tall && y < (lo.top + 34) * lo.px); fit(w, h, T);
    }
    function size(q, w, T, tight) {
      win.classList.toggle('is-tight', tight > 0); win.classList.toggle('is-tighter', tight > 1); win.classList.toggle('is-tightest', tight > 2); win.classList.toggle('is-brief', tight > 3); win.classList.toggle('is-bare', tight > 3.5); win.classList.toggle('is-kb', !!q.kb); win.classList.toggle('is-slim', w < 165 * T); win.classList.toggle('is-narrow', w < 230 * T); win.classList.toggle('is-lean', w < 176 * T); win.classList.toggle('is-broad', !!q.broad);
      win.style.width = w + 'px';
      const cs = getComputedStyle(win), inner = Math.floor((w - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / T), sk = skip.isConnected ? Math.ceil(skip.offsetWidth / T) : 34, step = tight > 2 ? 9 : 11, tube = Math.max(40, inner - Math.ceil(countEl.offsetWidth / T) - 6);
      if (!sized || sized.in !== inner || sized.step !== step || sized.tube !== tube) { sized = Object.assign(sized || {}, { in: inner, air: Math.min(inner - sk - 6, 150), tube, step }); view = ''; }
      paint(true);
    }
    /** the water is as large as the window */
    function fit(w, h, T) { sized.T = T; sized.x = parseFloat(win.style.left); sized.y = parseFloat(win.style.top); fx.fit(Math.ceil(w / T), Math.ceil(h / T)); }

    return {
      show() { on = true; open = false; mode = 'start'; asks = []; run = []; n = 0; depth = 0; told = null; asked = null; played = false; corner.hidden = true; win.hidden = true; api.look(false); wait = V6.motion ? 1.5 : 0.01; },
      hide() { on = false; open = false; wait = 0; win.hidden = true; corner.hidden = true; field.value = ''; mode = 'off'; told = null; asked = null; fx.clear(); },
      layout(l) { lo = l; sized = null; if (open) { place(); paint(true); } },
      frame,
      esc() { if (!open) return false; if (mode === 'all') leave(); else shut(); return true; },
      /* keys that reach the scene: the focus is on the water, or on the name of the place */
      key(ev) {
        if (!open || (ev.target && ev.target.closest && ev.target.closest('button, a, input'))) return false;
        if (mode === 'ask') { if (ev.key === 'Enter') { focus(field); return true; } if (ev.key.length === 1 && ev.key !== ' ') focus(field); return false; }   // the letter itself lands in the field
        if (mode === 'told') { if (!MOVES.test(ev.key) || win.contains(ev.target)) return win.contains(ev.target); if (!ev.repeat) onward(); return true; }
        if (ev.key !== 'Enter' || ev.repeat || mode === 'all') return false;
        const b = win.querySelector('.btn--go'); if (b) b.click();
        return true;
      },
      _st: () => ({ mode, open, n, left, asks, run, depth, told, asked, wait, best, fx, page: A })
    };
  }

  /* ------------------------------------------------------ the words it knows
     27,007 common English words and names, as a Bloom filter of 25 kB: known(w) is true for every one of them, and for about two
     others in a hundred that are not in it (those are asked about, no more). They are the words that are both in web2 (the word
     list of every Mac, public domain) and among the common ones of the vocabularies of GPT-2 and CLIP, and the names of
     languages, file formats and other things people may type here that are not in it. Five hashes of 204,800 bits: known() reads
     them, and whoever makes it anew has to write them the same way */
  function WORDS() { return 'YYW7AdsGGAic9ypgAVyH6VhiwpF+GFOHP2GYBtqic36V/q84l9jV2qjz0ceVfdFdTMlYl9axPvskk3WAtGbAx8K6+KGskzGtzwl1bmCuSs++CeT+rYSHuZtp+OQ/xCYFe5c0aw4sIjBgp3JoCajwUpfCqWlWNdTHmRAZUO6H0K9s9LRGGn9X7WIpyCH2J20Nr5l/EGrx9ZQo/Ufr+lXQ0CQy07OiAwQuKn2++TRcTkDgEIRq1boLBYjRJi28XeuPi1UoA+2RrNhhUIobTufPEW/iiOOiwu9L3136y7GVoUiF12q6R++BO7tl58nUxkpbtV7e2CUrmZAzz25FoOMjwxA8s6VjFGx2fEaDylwL0VJAwgVUtRis3MZ3dBqkMM8Zy9t9hpEVrBfZRl97XrjCbJXMxauPLRXlmGDidQzhDmCmI/BOFw1rUMmDAUmnhyon7LO/sUUkAg+FiUt7PojQzVFaCjLI7YetHKRnJUDg+qcwG0Be5F9G6FjJnqkSQRupWvIwSTbro96Gs/iyCYnfXR4eCTHyt4jnUxSHN+xgPV4Iu0fs/CVSltfkJy4F6M0tPnFnC1IjOkVW3vErDssrRoNJEMKmOCm6EnAJ5PfVyL9ya4CZYHBX9tkfaGlNJa6H6544P1gOOSoXh6RX6VqhLyFWgcApsZnUfGiWJO/EL0bzFL5bh55nrfMMy1KIfbKwFwwT6Ger8zq9y4ioH4okGg0whq8+SokVrEYBiApwdx3l2udvGp7AisqqfnRwcvpuBXcEoPQ6nJYmV8leMh8M17UhrEVB4X+eCZngyKa+Yoez1PinpRfLmA9SK8QLtMwv1LJ+lfRmsY2P0gzBC4vlzJ8ePP2VPexghybl1yfoDpQ+TA06vaUIHainLqJgFRHpa2CfRB+zDflx0WcwVvX9c0ZmhSFhHWZsMQsPBpDcOCDhaoBIa97i2bgXNrJPHYKQg1TxPNULGuH6z/KbINIiAE6Lq3I6umzsEEs4YJIw2oQFJhsxWhUmUooiwB3aLLIOpsgORG5rBZXLHi/wHyTzxbZx0tH2omqBX0qrFRaT64I5B1VCssmyik2QPH4gHbyFsTzSa0KI4lQv2RgAA5QtptXnUJC9ElqlhL9ApD61aQrLEsd00e+eZlTLRgP4w5jVDxPVK3uTM+7S/paMTz+7A4JUCqHSM5x+IcrlAm1/r1QasFIuHw5IkyfKovIPrBUfFf5XaWoWDLInizvWKcCB16I7mzvFII87NA2wpkC1TXAe9zQfVzqHaD776b79h59M0+ZzX9E6+xpF+nCRbX4o1FI6FVCjv+a0GgMmmvBKnHZQglhDGpxClw1yYi4osqrrh7WDzkjjXgthss/tQoTXmMCrZuojdPyp1z0yp1I14fSdmg/737lP245bA6ohwZGQ6J8kbQDVslYZiP7igo6MET4yoen2HoYnrNAkUe/SAhbyfIKU0zBfawcVuuh8pWksJwqunPkbnqXn/gj5UEkUjdmTVgRuKy4ai6qDWvZsIo/IxcwIxxPEgwWz6WhZPVaVUoCaSknIP9VG385av5EQQEVu33+C6jZs4t4nkRU4wwhDMOjSk9ikC36CKHVi0bo06VZKqfhRUIg0cJyLfU6LAvqWOE3wd/N0S1eIzr2ndAzI11EfkoaZh0F1kKnLkVjcK1YFX6GVZ4QlaKqqHYm0EPcGs+a5cYG2qbQtzJMRDGqw9JpSRy+JTFuqOBwr3I8U8TZvdYMZkt8Mis2i2jfWvm2KRklgowNousEI6wTx/CF2hjmHkn2bwtJmva85UyCJffx4KeIgKfbHBBLv9MWbDas2YAtmYdKR6JKTqZloXldiXT+WETwCF98rNujAKvs1F9BWohkTg2+viBGdwhjPWq0SyIwwUMJ5I2JrjBHEAX24W4EnBkLmnosE+JFny4rsCPzQCgQKLRoBCQYZNVKK0CLwECxoBfPRroqTmtL/6xkig/0V6gC/Tjc2yiwr5msKB02xn0tO7drYk5el0ESnajpmVFnmcxGbjBOOE8OHnlQUgORHMGfwEhFiig3ANty2yBCfCUFkb7CNIK1fRv9J4CRU4TrccGZxeapBTpXN+2BlRoAksQYDMoWJpQQqNXjPlQdH+vyGlVn76Zfs8WqxGCf80vl3879YN/ifOoeoMDucwJTTX11GsSJoKvkJCVW6ypefw5vkUjljzjoF0kDyAdLuSQpDj5Cm5UbBjoRvE8+LdXg870shlMMIo1AnPwcAlLIXBu9Z8Qu/EW3HMpHvvNcE1DirdUmAin9vIWoZ0+S3PZRadT7tiIJ4YSQaRVPJOYvhBXaMTNKh6fIPBd6Nxn3DtDbQSOxePWrvd6YEmhoMYPwEz5wrdMF7/Bw0A28RVQqviRkAgcjiIXtA9jSrFCGAVhe0JatIuIztTuIVM0VqXbNLIrVnO7T3SrbwdeSR0pVEgaD0PUC/vGQCsSLnnDJ0RM1ANEtjQqmxZ6c88SqOrmymDMG3/iDgu4h5Th2mvdEn72dJt1Ji1kDg9M7owetDED5bqGR/tfUBFynClvs1YcBgf21r/5YfxCIHXRVyYtt+LSw4frDU8xBuavA9ghRUXuJKQYZeQVYxI44N9ZEwRBlpZmjxIcD/fRbHfQgZ90dvOMne0BymvuGDslw8rH/6Bfe33qacyHrp2qi7m9ZWVpOnDAQ3YL02Xojthilz/6TOOTcD+/oCIIq0joPhtX/LpjXavSRk+1WKtG51Cur56j1+QYiUfZO5L/B1xKFlocFM58bviScgO3Z1ed4HrY0in8AWiMN4FdKMUqC/oBPEwlajVj+JtG45+JFWIMQqK+rSCIQyZgEer/vDZ6bIkoJeG3cCe6kNvywrbEuSBmKa5aMEpxc8O9bcbZOCvmD5gjwUGokiATslgFU2SS352suJz/2WMKDKhxwAYUyISUEVPBZZcFGtI0YUNd+TcndIg4mzJnrc0gHm7skgbiLxw2Az1kgkKoAHrQVo8yAdwjw6PwrI8BXY8JMiZGVJcXW0JO62puw3uqzoV4JkM9zJwQDhhvlhQmAIhYA2dOS3hI8JtudGuTlte0IYAV62v6RM95cXl3CAROqr8Lcmz5l4MdGD46+ILBDhpWBeXnDYgU/+5SOKRAXiphCfReDc5ag6otTJjWHsz4fkvtbXQVtbrQBMekACIVqPYfVD1vcErF9hBgYIzWh4YtbFT+Hjb6kYT6GavVrUys2OXkysE8akTY1vyVvZetSCGRQkJQJilKdoYFLRNkGrRNkmvb/FgMjFMIkocHFUuAoT6/k57T32JTNgZvCVJkwD7pHryWjiIUBNHV4eEgxdJl1nt5Zmq4OL2n1Eum5KJfk45L5T2WKxe9XRExSN0t65ytOHinwIomK7EAU9XMzv7WjCkoGIASflvJM27RXIfxtWC0bDZP+RZ+8BPC/KdKlYceQk9gSXdEx0N3Gd5wXW5ujKj4ovvOL2kUao6M/Mq0jzzuZiA0PK10m8MVXmVImmH+R+JfbvLWOVlF8u0GTD++mklPsDxnTxTTVuF7xqWyzt3O1M+egZTPNAVkQYjN+Y6AEpT8krBfMJdZU9ZrD2HA2jnYSy3KTqyCbnPNHKaWPQOO+HbbvqTxHzy2cd44t92c540nYqESaEinis5AtwScyPZg1RZ1umQQ+z5oadnDxRSZlPYcdDy20wAchIEVxfuPXYPu8ZeWMj3StoI8BnLGiiQQDuSApVvsj2nVr2aSB0qFWuJA0oeQOFQlA0fsRzUc1wWWYjN8G1mV+Y1ocsP0+fAbfEmRE60vZrD9Nf7XG/ETsln7kwLdgIiALrICqWtLs7ncu0sgP5/sAaBVyx/wc7ot0Z55cL+m0OZ8uqIxdTXJblJhkCsanax/Pk1j6McXk/qvrXBh8Shwk7Y6uS6J1cyJxrzJDO29Kz0mWohBcnOFgc4MujiFoOEKpcyiDRhHewBhdEII5sFEECiMcIlpQtEeyJMdPHmC64hoxu8nRfQQu9EMuNaHpBSo4MqwskDzboGM9+1e1P2Om8Sagtkzb9C8khF5Kp6lbIQyIUh9Gpw2GwfchnPZt6drwmqMvgGFdrVIq12O5R6WDZFTryj2SQBfVzExRlVUKtPVwPeXhUxBufLZrSGJi6DYxykRKoGBuZW2wJBjFslex9UKfrhLYi6Z1FB4NlpU5Bo3QonL0FpmoiMmTo9+cEl7rgkQosSi8CvkaFSyulTfOVU/jMTI0i6VL9rh7/s/bKHqrdAYpp0aCDqHTlAdjFeNkCUvhPI4hcDU6k8u0yPx7BMLUXVQ87/Gd0pqV5ygcendhx8YdjSScBDAbT8CzcYDjPmvCY1YYy4Eyq/52pAAYrveQS08Tt4lxECQiArwFB23hslSyHUI5FQyDtzD02+DaDnpZGipg14uLfZGfGW555hLm9Ra2lNb1SXKK9N8QEqsKYgG3cQ0u7FxyQfCEXtVMicliFTUmoFaW8CP8CYXeT4aPXZmqQlyxIAEy/X/hTeCGZ5TaQZibbGWI+B0S9INtCqDfoOCaU6YB2cvXRMHeDGLBb4dnUTLjyVL4M1uyp8yXdjfdl/TRNon8xcGhaqcEiUX1sNedMgSFetagkbory6Q9B0rAdvUf3xMcrECQWLHXhgR4kQpvig0wjvcSyWq7O2JFdH5Af6nuUB1yoFSN4czLYnIB8KNgoFOejJg3QCGC6SMHx0TZZikZw5fTqgpV8G1qvcB7D5zm9O2FAQ2+5JlygRHS5ifGhWaJPippYnMqxgtsGQJZcJV7PYUJJPgGday8IUYKaQsaagyNiiQg1IbTeBzEk94LTWnQGWEwcjPktdkDWoMckxVEg/wwA6hCsTeoUjAs+UVW9Ga7SGsxkqYyOEl3qX1C7e4fo2t8yqNXIZZPYFCyvIN+1PEfNuVBfSxswZObRb50AaxY54oiTVyhq8N07BbdZKx8NOuQIHvRv/6Z1q/zVah2PMfyUqIx0e7VZQNZHsfY+pOX0Nja6BIXIJhXxye6jGnMmsYvMrwmrp49VAhLCvzsOrC4tgvGrZuHa3B9z9QBpwbBkG/aWAVdi+pJbBNKiCbxq3MoUaGsO7hQuEA7EFccfJ4yQ5ewgRIPy5l5G8ZfAW1gCoUnW7zBVsSLrvb7yjF2qCOu02WzArBYsMHvTL80hhWC5BhmHTcm1u+swa5hpLUo8dNqPJWSrXpF0Mu9boaV9tnKMPoSVCF5qWpwEuA9udidKKjkqJAmlMOpSDkXLrbIXdrknz5NRLPr9QPiD9F5CdlEZibqrwoY5HEyE+C2Ql2sshi19JgrVLbf/56FfSroNZAyD6J3GPBL80lr5t6OXyKMEU1k7tT8anui8h5cfigDVQBUnSuDR04AGulBhymgbozXtQnInoDnL+G7Pvg2z/j1jGDBXEw34Kjd4unzxXTUNAvGoS91pbeZ1y6CclMa53AuwwwGN4E8qcTwmzcJRzvdQDVU8PASdIJWgcHrtX+lv2ACwKVeDYiD8mfAFVB9JEyB5QNACtbQ6OCAmdcmFB77Kf7t5Dg2lUwKKnWdyEYqaLaxH6TTvYURq6dxw9QG/Kb8ltVJWxfyCSYVj1daQXlyajUa9yuXylWK/GjcCOZNngwO0zEABiiCIcoe5jEhbrm3GzAmvpwRAhwuikHxloAm21DdvPxUyLOe4Ea7teiQyU20eZYrTMcDAYFDgS5LNG6KEhClDlLlYvIJYZJKCCi02JzjfYGcHpTW9/wLaDpx4O/T1gCJozE0oef8/gPry524ME17kA7ckf/AKwSe01ulU2ssBcaDbvDJcTCkrQS8v17Eo3rSUqPZpBBvwnHhkMWmcqeUfUczetsz0gViOOtSzL8/Fy9eCtxjhpq7B1p/tImLXbNMaXdt/li6SCWqpN+hNplQAFTXDG5thRpVJpShoQXWcvRb0249VkJCaGRXmnwR9DK/zMbqx0uJBcG6CJC1aLOSriZekyxy/NPuXwAs5gAQzhndz0RNspm3c5JeyBoj/r8FaW+g0qiA9gj5UyS7qo6cn4mhHPArDDCUmv0FQqigH5eZFSm3aSAJ6P/l5iGUqXC3sAoZoC+I9ohI+I/qpBYfNUmWQYxNuYDCrtFU/IvLSt8miICW+4HOynbrmJI7rteWYLJFoeAnsW5Lc8wCEjGKXQzyPxeXi+U+KwoIhEx83O2oZcmBmQfB7NMhSX/FhPkFVGS64ZjzQknUXCvCJzHffPLdIvzkYir/hz4zxGpRwwhF2MYcL2EHiIcTaE9Mqdw88lUELQ/J1gV7IjIMK3hMLbHubwmPJOfC+wnSqd16RcaoKtn0ohRdCZTKJWppDSwpEfW60+JjuDqbFy6NM9V0OAA+5FpVSEIiN1tvgFurVl6Gte2ZclVvLeWBRmRopfSSfyfHuOgXZEW5H6cGU+mqJbtqcymutfARUZj8pyEONJA4jIaExmR26lhizTgvmolf/dswY50jSEAUUyI4F5Hk4mrsPDbjmNswO2+eUA6JakTSjCkGIr6vj3+KJp0GQmGCOH7SVBug3JGB73oSPI3cOtrbjXUQPcl+yy6IkpAa4+WVFuXzooAsIyDmRA7+yV6HYhn0UKafiS84mHN0+hFdIcybgcYqoMSkOVwSZdPhaFhyBXZo/tOpMPKSa4ACWKicSiZaggkCbuobHJCbghLUiB02TT634xFaKZxhN0WRx7z9Julz+gMFhCOa6/gVaOwOBiIp0kNbxxW+njlLhSPFpMW2NcFdy7MLzVmIaua7zeKKRF2+ISr4eXU7RB/zHlRxUh8uqD3MVNUUAt4O5kH1u8nXcg+4IIsC2blDPIcGkW0AZxpAmLZ2TdIu9KxG6ywMPbPmAaLLrhjt3U7TXYwY5gGa6UymlM0qrPYSrIUMJpIf0HlcLfxUjzJOccgzHfr+PkUYd8kKBqYTPd2af1a3G2MiUjkaDfoInIOnRB99HdPAtZB3s1HiY50DPt/D13gM8W7CtnumSo0jXrn3S53PFdmImwOCHJsTPxpdjkukE4pMqRPr0ZJnQ14TITri2YzQX1cOs0a1wdTJLWhbo4i+Iri3IYg+GlCyIGFKc0ayClRLQBZmg8sX1G9rRxVk85kBf5QSaZl1lK8wdCe8p1c5KfQ66prngjDiAAOZUQ8Hma4Q6/nGFAJOZiD8z8pBZjb6uG9jbPeK/NB3xEQQU0RuG8QTlIw0mvi0VyUNGz+qhQNDMm6AsjdXAAINhM+gjJF5rQ4RUV20DqKtM1Zfu9ZGb5pxn3QcbUGOvPhbWAEZoS3vwT39R4exrMZxStvlo1/iZ/LA+OFNsHi01bxEtGpfObMYOrdaJCecu2IAJHaCeP6Tv81I4QFndpCfKc/gxMMs0+E2YMfMIS+jPog9j18fJnJ1NpMXrPl/xDLZ6j1C/RAfwpI9EQ4qjGVMrmQVWjvKe4d9nJs4jJ+tdI9vvf2TUuuygI0QKzSoNzFC2bRTghL4sUwZ7wDkB4pUcQM0AN+95ZyEWegYokMboexi8zBgpIJVgPTwn6upfMrJQwuoaAgVT+rCR1wdkAxwFZB8nCnRM+nAmyQlk28sLUyXZW76+OyXR6SnvyPl0a7VJpTmzcqK+lGfnHD8H+tuSiU8l8I/sK4jI7kxpFAnCMGLr1wVzDCTZmOWoXw3gooX2TyYpSAzsZn+ySiG5w5P6EUrDYUrpdWmo9PQ6duaHpEL0NpxVh2LVAMj4TGsJDgAZQNiWr483FzH5bAjK/dzVHMd2NLkjbW5lBlGFd0/LcoSeWiNJxhM+GHUT11UdNr43Z0EBB9S/ZvsE7f5hoICtURYkHAQY6Req61F2UkuPAemw1c36crs6tLMgjSQcyVGPIguw/KM+hVonfvkrCFuyQb4+qVh5XgN8Og97fJ+vTZYAtjSCyPD5+utivKl41cPLQonJilZLr1cgeEttWsqgkw12shtAAeaLDQy2k9lD2wWMciom5xZ7aRqTtDhgewOMBVjkZOqV0jxyPpza5SjEbrBhYW8JTIC1uQ/0yM+esYR5VYCXEc+RrZ0LNQiNYRJp/DwmtOQe3FdfvvRCE0uhaIhiZjcZ3wqXxFfQ6Nj7iWVcOsYD5Rq4vJWema5h1lEN9nNogm1WCljxTo1Itk3msrCnOBmF2UJuk2fNNCIBNN+tmf0zNSklgv3NX8PQzFtAogoWCFAD1xVPVesKdtixlHYDQjyvJEMTVLSfMMK6GG2HkzuH4na5MLgfnGhSZMPnzwmCiOU2x6ZAXisHAWKIunpA3SiehPm1lIvvoyReChCKMNAPg3ZjTwf8RBDqNA0BrqQNN7zfu/EqnSdPasj7Je0rNmv+AsBPmeeMNXuoA2FjDfgL5oUuiQ136eATXvODpUNIoj7qidbVZ6mSUoDe5YkFXfmBcqB5VQWPHUn0Fda9AI+mOzjp0p/asjhqArV4INQ/YPu1Ij/VUy651poV5FVRn1lGOUUQ6/D4R6tSH3xDe3OfS0kI3v8lCICtPpI3Wj6rt5tvUBj4/dcajjlFpWCWuYOyn/9uC7+T+0sj/Muhl/EZpRyawR9n6wdQcP157sCyVBj0mWQypU3TcPv5igComwmWZPgEGGhvqpk+EAPoxcgoQXWpcgyyd6PJVzp1dAcFHY2eMjggLirsNMEtYREK+fyOZvaRdiRz34bCqRL8+WeWTh/9mMT52OjGYFzwc3ffvIVQVr4aYjz3+GoEzv6/m0DFyFku33N/0/V4ebcyRgoOy5DyKRNQtgMAdNcPKw8bRjB1r/AawjLywCj8RYbciPUGMkkrcLmX7ZxU5xc8StIrXhY+ecRJB4afBfq3QI5vUE68NYKIG0gVv0sA5tRomytY5UXBDl/+iaQuZoP3pTusPb/jwuBelPtpO9BqGCjgOmbTBIHQRyctHMXh9jwUrAqhqJdB0BRgoulgcrsKWtUAKv5oMhDIG8LgO5CC4pgdkOhxzj5psQxE0TZ/Tny7m00U2A8kotdGxPy2sKG0AVFrWD8ba2LBMikBpYW2y7/KX9lF41fKSuuFbQ0MlkuDW2c2gP6KCzcoWns+pFtwTUR597PJYP0j+GH2c8XVBK02sgqQto5g9EykrC4LkfuzKAilf5EyTQUc8wdCyVHBrEwMLkhlWi0amsA1Qd6VQIQ1LKK90M1AYlwGSVOVKHbfpMqDRKni6g0B/Km9B4byvR00twtbCWTA3amMDS9/OYf41h9/Hkas1v2GcoHYPC2VEumQK89xRt9sLPSdsyKhvK8dcFa94mpht39Y5ZUY6sjK2/+Jhac/OHHjGgo6b2ZOzFRtwE4w7h3yl0+28QbVW8gxspfvWFUQxWT+W5YNUpMcnFjnHqoVKmATTtPgJA/m5gdQw4Pgq5Gv/dDyt8UNQDd94voPfMguoiphUKFA4odNsI0y9j3w7OmAX9NwJ2PNfeauibSQs0fsh4gks5PSzrTvPAcjvPG0jYxVOZy538TDNIwW44DnzWfVOuOphRwLZVow8Aq9tRXEmN1ASIIM4gzh2K6P4WjEtKsIcDQ05jgfLWYD/1v1N41DWuk7NZwZ5uXz6xnQaD8LNpc898baNBKQTDltr0SOYbYQ+bCAAfuoNXZGypYu+Wr6FxQVkuv+zicDXkn/WzF0Qi3b+m2YMLfTMyZkGi/+zym34OaJRL7hhRb3RJKuSdkJf2GU6iBXWoF5blYJq5jN6Tr0ECmMhAVl1gfEpnSKnUhUyjZGkE1h5ze3iB+IcwD4Jh809uGFRSEfS3xZRGtjBXfapy9IuYdcQTN5RJ45Kn0WcO/v4XSvzVju05jIqTLyckIHEA5S3pwbIgvPNmsTFxhDFaTumgkAZyALRCeR0JhN1LkpeZHdJzMmhKXy9GHBFE4ityF+wVNtrIVJ0aiNKwZVU/UQukZFVGQh/uBymg+spVH+aJpHctD4vwDw+s2Y2ESSAxjtnacCbYVVUChFk4eQekbR6X2vyWkxJPCpJ7q9XBw5Y6T8AzxTb9tA7gc/T1grfaB07PConvwA+RSacOLD8hmQzmhiz3K+XvrYu3xyEildHqfXkG4dJ4t50qAOpWVRt1NU2DNYjGQygFS9wxImbQTUaP7pwjNsEw4GFN1kKZYG943+jAbCwLRtRa92dGeEnHZ4Uci2hGBfbaTLqD6JUUwd0cRquzx1YNZNCEhCEMH1iUxU32sSJlXJwB3otcn/WAq6Zkssw0KJAPp6STDA8FFgChfyryPzCioVYfGr5igwjuo30lqbvHlskNjjm0mM/syPN1w08TcMOInwcC+f8RydSexHkXW++YVpqvyqmsLXnGsd13GpqBHPQtFId0vnGYP0WHmFLIqwO9l1pMh/w6wByMZAy74ycJa9Qf2tB3EASHJC9avS8r+zhYgGFMDvmbhID2rCQCl12lH+hIgSwTFNyMGmFGGHmkmPHC+ecy6jiQN9rlWpDwEvgoAafxm58SCCyY5AOKbpHdD2DXrHabcUbFOMC3xCY/VKG8DsO5kTtefEqjgxEdlchkQLFsUWjkpA6iqRzE2M6t9FXI5xHmYiHQaHfdnXOYcqBU6h+89uZWihlyMVa3ChW9mSJoLuY/NbV77hDhLcIt0fS8l2iAmL5d0gB8F1GhzHEmIZJwENwQWJfKf3TNLNXAOlQiSSAm2sCDIiGrGdPQ0hSbl3GAknjRYucY4QBgIpv/oliMXIuJRRHciU1WjU+oo1JBSwsrDzxhs50ZQ9dWA3qMvXqz4NxBVW+3BApjEZNeQuh/FuglL8Js2QXN9lPqTdKkJ1yUwZkUgYIilNrLolLfXleCIer9HA3TTb/xI6lz3R4YPLg8thNCOVpS6ql/AGmhXq6QAHa9aPL0mKMF5Qf9rq8sJHX2sqWKZk0HqYJLDPZNTboSKPrcgUA0aq+cWiBWUHEcnHG6yWo7o+Q+MG6xDV7gDOqwR9pZ6ioY1CREpyS+GJm56lRoFyZb1THaN9qSkwrusNV6DRt+x8evaS6nIgpiMNx6KV9YlpgaEdipCHHNMwcnxRWzJHFinIIgJiHH/szW/2wyo+5hWMxIDzqQWFTyBJkFz+81SOtx6ZN5IEyJlcGbGIm4W3BWZdY7GrplzA5TxpAhyyAEh9Y+Y/AZ6cGdNb8EKTg5Qshc8oZ3NGlEzqBq9TlCZGCyps+FasnUHwMqFmw+f/h+3sU2hkTkqZfV8yl6vgxL2WvglaQx+Tet2s2qc024lyyI6fNVgp/VOAdosq0bxQEOg1drlAICUi8FIBV1sA6NVVB2Urlr6/FC2zJ+FQTG0jVFpZqf2+h9MdRLsKopgjd3Gk2u/j0Lrf/UGyRk2VkslKiUwijPUttXQqphW1876suVFrjqeQfFvneSKzKvVK63lGjM+AHlLowWsEjVWlGvoO5o6LqbhJIiFdjzhhf2Lqeib/Qok2/vey6/bnKiBu9So34OsOxepMEnntyIvz0nY1cBw/LIbX5WlvQNHUU2BHyqownHZZO/MdxRzQ5KgzXogMnkXxoSiH89YZgFUpMLbM+t5Yv0uKioshAjmwZvfXOhcxBVLgwtqAoIXN7QiSFqzkwr8MmooKCSlJyJbrYLIxCCSQDqUyIp0c9FxFq2TsAJwd0j7TIC9ApO6oJ9tmEcXyG+kbB+VpQ8iVbkCEDib9Qcp7+kU8hv2/I2XNgwlY5zpzCXI6a0HKctgJz5jnBkcU+BjxtW+oxrMPauPAk5lAC9FEXIhrwMA+cwCW4mctARxMesdCcdL8vbY/D1jsgB8DwA4toyU0ga7La0hceWGefF6Z7o5fOEI71zd0IBCqK9gx4/i6otZSRT/jHoBKM19AaoH8UzYGHfTtNUS0VNJRpLPa11rz8J+qZ17IGqf1MTX5eUBq+iJvVNjOKDckkzSLcAaWkhxr0tXQxrUNQHt5j6RhettyZkvWHqDWD4CBAzje4r2PhvzJ7twd3Lp83k8qCKbg9/oGVdoIGtOeOhioxMk93y31tULodcMMPr+jCZ9FdkSGPd6/zCJ+c2mYaKOOoaYYgeMrj/zmEHRhFRzxxQHVmB8Nk6rDykooPaXd+Ld0sQVfNMA7oSQJ6ETVpO0PR3o531U/HIBdJApQ1SqG92ghZA86pD5tbiJ5gAAGMm38tCz22OW8mad6dcWjlYDHQXpKMgGYK8zQrgkZeqjQowWqeekHsaC40zmArAt9IRIxkxd5yJJcJAsM0WEz/AxoTIBMjYUUxtD0IjnZpbBOPHzc1akJlHFFJokaXHfxtiA6SdOhwbzJAgailctMk4vdidI/kVg6yyklQd/YLcbY9nN12lfEMq8oqyiXC5t1irQJfpn4OSwrNRtPYBTSI8MF/wHBeEkdq7Qe054vMCNxewnzr/JWkYrmboAM+YU4QJhO8cKVJNhv7zHeEwIzMzovjWRrQvNPULEZOhW8ZLYBNb3eqbSTJWYlBNYaHrLgJdY+6WxOovo9W7TeE5f5JAX+IWoSlfOYCXVzn4kMqxzTk81+VWzzKa1TvPtr6E9C1N3AwLNWJeC6uxInUHhCBaxYBlCtj4uUoxSV8AvyI4yfxHEoZ2g4SXNfgKGEfxDHklXKsUee64VqGuBx8xNwXUI5d54FSEJBty6hKAkkbNBvdti9FYw0MSwD0kNlrihdj59gItRR8dKA08LzsLO3Wi9BQEEQ504Wl8gTNm9wHeCMC8c9UPOMeWEDq0m6bh56w8UGICyYuPxwlmqb9Z2QCRw3yODUkz0Bm61sTytBGPtsKA4O2ITqHbUSELBd6cPaxG38zbnUcJhvkFtw/yAUYQ40trQVtethIRfyCeinijeSqWjMRODJqWUPyX0YQEhs+ECsesKc/NCrGw6xCFMuPsxiRg5a3nmDTWUOM4tPtpHNONolPo4ns5b8bvO9vE5hJgNckyu6LArPwCtozqNO69MZewVzDnxNmERPC38lEHS/BkQIwGCV5+5CpGmQQ26jct0JJi5ryTTEnlUoDXdO7OWWOG3iMfN6SJOHgADhIcGaDWS74xSovjX2hUGbwu4ziRmKLRtBfB8EvGzIivMg98Nk9dLeyNKeMlpRBgu53xq6PjSQwpWejBzf74knm56x+6b2ZHph5Gy9AY7PMlP7G8eLMSCDeleO1oArTnesnLV3hA2YyIcs1IjXLqdiSmfY1Q6UXKPWL0oel9Rtrh1ynIjPqzWVCtG0tBIb75f4eKtFM+4rWbkq+w8lRZJ2SiDkgvMWLT/XcOdb1NeG0k5+wVRrw9CARLje7igBj+37h5xAs/F8JOAh1uLWwsEbZYza6eJYe2F347h11zZC1mzzoOZCMAxuFKfg5d8HS5eZBIrhAIJ88YFQYpwsp+N0HSJxweEOfNEmT/Emo5s+ARfjvZbkRwj/Qy747REfgVETV/BasbFoqoyErRopuxmY2Zjb7m1JXYHcG4UAbAJXovjoTuYgRFrsEnq5QAn6JQlCrw/NjmWr46UfQLoSEhtIC/RMD4ogxHusvPQrVHd5IQziuZRaJtQPDRmC5qS7BMmwcLAi4gsyDIfJioxKDJbvFBLOGjZUVDBAnZTgZtFKFY8WwFp020KB7C+e5GmFb1eEkhmwCVmr9DOoEgH8Bh9mcPxWVjSUIVCxcb5td71rl1Rfe0aconqlehBx64T/wQ38SvMxSqU9KVZ/iA+QMx4YR/ZH8J5d4k6ANuPHhpeqTuqhixTH/OzqjQ0uLxeGQkbMIGRhaXOq38FyvZOiJKvs+RYtDnkLxgvcnGNNaMlkIAoraf4bLD9lftIKVZp2pGgmkEjndXZSp9RA1q/AL/fR9p3d6kDb0zcXIvpCwvxNRa7dxSOXgTUyDQDMjAn+iahiHPzyNI4QKwQecaJuwlIGWKbkhJtZcfk10YTrFgaUIhaWEZjICXRqqNzvrwtXB/H7QnOoCtBoiHbAjb0uAjLbmXbFBuQOtWxogLUHvUNJAc+yezv34HIzmgHfaAwoRG3x8KWA4Ig3Ioml9dPsNvS2PrSRSuYpsncFO3Hgmf8n5QOjBu2lrAuSjcsOrEPbkLK7n4+FnCjH6p9eLax1+/QtYZUiRuTEJk3piQmRP/dB6j5ZfAKar7xuPhueM55Xnz+vP8L5PXpWd23eHm4EiEcEHkv3InxO7QhH9ksd4XnF2p+XPJlpjqZrLAwi85laH0a/kDUkgoiGV3wMDitKYaO+O13RJTCKY05AoFek1IXghsvkV4p4uLj7LHeBGR+6HyQBaqe2ZZozvJYO8kkGMxnqUFA4N9QNK1EksJyGGN4r2EjGq4BIgpbYkVQLWFmztSjPCUQYFJYl5ccBp0GyeRUVyH2gPU0iyKPFje+yq3ocihC5jKvzFBOOZDNmkZr1HhVAZn57MOUdeU9MrfmEcrdCDSBSEto3ciUaTUQJYWdseArzs6U/Ay0ngZq4xnDkCd9+CucknCGjzstybThABbNpEhqydAxzUTKx4DzlZRbbyFIwYzFn2bd+5uOhwI9x55Dzu+/S4LThboGmmAD9MQUi9lw9bfkBGWbZfS/NAqkiI2aykxoMgRO7xf406KTZAHkYqpSipm5Q0GU62UXnHZLgE7VBONyzk+JgirrYrY0K6nlzwypgYNjBZ0MUkoQ/Wfh1YjHYCvOcrbUzUCb0yK0yN0j0fObSOzpAeaf1Z/hF2btrKYtTlK9wJgjYOK6FnInzbcUAWwRgNAouQq5s8oirBdeHDtJiw9YY3X/QKTYjrMzHyFjhra67ADsohMls6HH8bJ51CueDxhLxZlx3yqOuOev0zDnUFuelP7ufqkFCMMltLiYGUBWKxQsJwHpQALBiqCWM8gg5G6Qi74J5KVN+zGJukF4ZDIikeuvCOFHvN4k4FL3duh1ikCu9xdHpGgPWVKPijDcGoDeYaM1UYWxwjWKhic00gqNBSAwB3KliTGPuqD/RupzWJujsFRjr9Im61JPhsDnqSjpcyQEZxJ5IdME6ZOAAt0QDE7LVq7sdAbBOuiFwsiea2rSIXsStSCWSkX+XEghA8nfIeQwNeYLMxjm+jjniiVLbGop9Jv8wzoJzy1mDpVEP5I9F7cIXypKWzEsu5kObIOyZxuoT4MX9QAz2phjO/NnkIV9sZcn8U5+eM5SRNIDeTVlpojsmkkJDW1adQgm+AhvMjlMdIyUVmcPr3tQ+IP1qSlej+X1WEA9IkuhYkKj3CfiwQZrLYMlW3UgelqqH/iPzCE/OrrHG7Dg0/BDn/MWSA+ffjxg41P1wfX2KcLbZyay3O8JVi0tLjK88SqRYx+omLDwD7lsBRRmctjsbni8f1cUq2KASIu+NXgBbaVBKBdGWc6vJ7sAHKu3DrJ6kS0+ypaPFLT8JTyFXT9tefUOG6qbfsSMDNrk2jZlvalRxlt+CfoBau4JygO+tuJzyq8qHQ4qA/GFAg+On8Apgh8pWZiHfd/kyIdYvkMYCgsnjSlNlwNq2WnZK6aEiTb4LxwQAM5jO0lAsxNZW697Xg6wOM7Bm2b9AJDFkdyCsXj0bFFlrY8eUWwpk+qQ8G3p97c5MvKoSlBcQjh2im1XgQEP8qn7wzaZz579V0sXJgVsGngBkbw9zUfs3ZyDtiHm/MasxDbsgOE/SBjLxA5+r8FRGbT2d4asdmQ5MPuvK6PhCwSZghxdUVB/IZQpApMJAQfZhZj6H3ruJvUibBradDQljDURD96VrRRGvxfqrkm7Jhgl7O1whKIU9YMYJaFc0zMKUHkTiIS0Ry7oBvUeNDfknIMJDEGjpYsB2cqBbi+vcyE07ly2H1J8o8KDfSkB747yauEaTA1WwO0dKFxFXlO8aNNjiQr4/4Jxo9BRWLDvqhNUI5/A9JV7DSy+uWJxjHhTEes2cNQNcdX2JdbPwnyWO4TZLxQ9jLyoQkRDBQMmVgGfoQR/CPXvCCcuQ/w4DHYoouMfCIBbdWZBkIMqaCF17GNYvNqqBxG2we8ACI5yrNkKyKYSNxReJ3d9Lu0RLtgMto8rz0jrXG1aXZFjVo4RCf4ViV289+a81gcILcn0mMJcM08EjJ33kqVpt3Yw+xWHFsBiQRbIf1pqklDhu0xhhAQp3zRZEgGORq88DnpC6WIViDhlwx6c2IAosGSKuSEl3fpmsw3pXATBvizHMKK2DH92U9Iw1e3LTYKlzLNoBewwwMWeXgGcCx1gfPpihAAYN/za6imqIsJ1wsSXNXfOYbgO/RAxBO2+V8odpZmKq3buhZjpSKwX9YSAAqqSgLwAz0oohJOAmCgdy2vRNEIJJwi+NWuwwyFlMmFfaYxybF58VnybQZ0GthUyfDNZncIkBVu6zZnU1fXAyJ7giMNlpyDkUCNUgmI8WkjMXB+Bl8EQWs7qbiJCldJ/BkxcZF4lDSESS0d77yifaRuUkKPkCfVyU0YhRiGP1HhrAH5mSJsCUI8v8UT4bDbVM7p0uFJpB+rKPlC1xaPpBVfwahpC2GMIHF0uzCSE37sV9K0xrH8lZRpfod21HXzlGgo5lC75rx4d2AeChQ1CPKzqFwwpD8OydlFFjRlmw6SVM4hKyIWtYgWHQ5Z2L842gD/QPtAXOSCdpvYJfQu5GyWQjShszVSLEOYoBbDyY1TZNWdlpEkhgEPM05sAiwh16Ol3JTfHpDHqkyMlX42zQjVAODD2syao7dwDVPS21Ih8qYQH7nFkjZTkMyg8XM4N53Zmrpa07PvHPA3PQ1GyCj3zMrAghAl5fjb3rYeZoaRMFZAjWdz1eqDr3egFmIxtptiIrhBhv1W/H78pGmJhB6Q0Do4rAI5ySPEOy0mVkj5spUI4N7EOdt5rGIw5JNsJCoMADN/FZ8dcczBagqN4um0hNYXDm/CbymoemF2h1Q6IOqIQA0jMpMUzoAoTYZjkPisIdZYkVMzSTJUZ7AgUV9gSS6NEyQ/K7hJSt7F0THWZOF/PCNGiybKT49G0WdH0uObJwwbx8NwgQvldc3E5dPCpe1jHI2K6By9fHXfhpv6VrOCKmx1ULCS4C6unLGecOERxe5crhOVnD1DNOWdGyDQjAqIDB+kI3LxiLO70ZXYqA3cKRcRvjoyKD0jNSHyk3L2ZLLBYGOCjXmokEy5gwA1jRu0aKujQLxY/YI/D7q0rNI7thIv1BNHCJs93fn0OXaMUjkQCeGqY1DyF6cMBnEWDfLW6d53epU7FGqBkI4FpAhOCT08Hg0hFjk5hvZ1SdyxAKPaThjQtnDEJPBiv4rKvmAUe2EwpPon0e6N4Fl1enTBFLlh6UFo0OJp3oiqZDcEhxpnzZDWfnixOGoqzzxwnFLQ/KOYDglh2pPXkMNWqrK7RmrxWLUvG/nV2M0w3SBNlJWgqmHxx7inu1tm04/jXBOqaeALWX+iho7iJRfjP5XUDgsNYSEQDtK71gGNuJyQ6vPk9S5oTViwKDpqjDeRBWulzBJT7HbTcaykWAJv3qoJLFVaoauLMp5qHbtta7h3q54gFbuRSaULwKQESlEicCqW4IKQ13dyWcD8OViwe33ALu1bbmsUxAjh5XrlfSlzgCQmB93v623CB0K03Q1sQlgrpicthwb8mdZR58LAUDReuyIUUl7HY1n8XgnbU0WLTgUQHdRF4AS508fZlyd0h4CugjJh+EQDSnraEsoOmRkWY5aRRIhfUWFEK2pfoipPYZL2EC36TsF1u8KEVJhWkXn2Ki4W5JAgSLSjf2xlEteHIVWxNt/fHAFqDNBL2RVK2Swt3boikA6rsrcnU5rfOD7hTTg2ChW4bKsIrlyragxUaQZYbvjfufmAG6gEkjNMltgNhdHP9nL+j1A1TIEowxq8MDrsJICZInWHOBFqY/zFczbeJ15DhvCZ4N2Y/wrfAzqMtEgD57G9EygQ24LOqWi/B6LguTE+KBVjveqPm2gSBGTlrt9h0PcmNiTF4dsnBKxCbPoU5gS58Ib9QuQ7bcOESdWdGCQJs3mwVfZ2jPDbgCByrdKI+tKXRErFYAmjkgYS61lLdYnGpUr/imEq2hc9XvSaRsfw329y4R2miaNmqczIMqEVxVIclSfvXesONclT1s2kkH4D5SGfKx7UjoH4m1vJM7d+7vO0pAVBhzikbZoKS7gYwwSwiEAoYEppe3ufI40nJSroa8qzV6SkT+YqP6AKdRyERkZ79JJPV11DRiJW0BdrP/rcuSO3j2oZUeFmHMh8ZRpSjQkE6F2nUr5WBs/SGIiW/EX/2GLVAh6C3shkSsKEZaorsS9MwMLN56HHHgjBXZVmUEhra0RSXN+o993SxiYZHgdIGVc/Y1GN6SVoBtr/ZTGDDEyzFMDQUOXToDd3Px0hkm7vlb6dZ2RmNiu6HjIBgH/1PeQyLVxj95VNvyW41RpGjxJxhJORq5C2q613ZSXPjpslxA+M5om/EnTqDCxkHbRmGjuXaexT92RU5WoLAssSKwoGPB2ydx6Cvl3/GvyerB1pKECQaz6a+yYUpDlJUWoks8JxzcHEf+Y9Ox+gKPd0ejisLQOXS4fXvtX7W6HLGwUOgmJgTVtwaKhd1aiyHYDMgo/mA9Lxqd/0RuiYS4vCRsYKGGuUjsvLGLhJhtU8BhUC7ZkdfXBCqUdSEmO4ueHfiaat5NySv/7roBdzMXKstWkMSec3OA82AQTVHuPfzTWyOH+bHsJOBvLQdlw5ooD4s8AuiQGuA0etBVHccmvAezBwpWXwWCLMW1CMWpyLgPFhhJMr0RmAC8d2oneSg87o2yoKDGGiLazDnEVFPs2oHZSjAcn7Tn5Or3MklsaQ8f380+mI2RiCiK0Eca1sEQ3AK8mDp4H/5AVCMFPV0A7o4r6FfIuD07fujKfhu6yiL+tTycRfGOQVfhbaOSIQLAqwsRCsldadAtivia4+NTRJkZtMQ2cF+e01TrecdUYLttaxHRWdI/LdPnYiYOdtN/q/+lbT5hOADATQBaDRBMT0f55SNhbiTh7+T5uwM/dsEgfPa+w/Qm21M/Aim0LFtUOkUGL7hhTY5YmkMpe7VLVk8WRX7deIhusF3jEJElr1hH7J0QSjAC0FSNorMwY2otB8JO5MJJb1AEjfl3OdjS5kGLqYDj7wsIMRHaKqZRi++rtAWwihATnW+hpowcO7zIJIDirQ91T3ohI7mDckapVDsEdKRVJd6h7Vr+N7aV+haVOTJtc24a3I/6PK5abWyIFhTS/EwV4boPolvCjXTOjYXQBoDD+MurFPPMhojn/JvyfOiCkQs+yobEam4mdt8yOPWTcRU2qnxzbsp3LixZTIVVGv15WKje3+Z7ays5RsMKYCPuPMNGimTbo/twAPAwjYXgIK6fEg7YOo1NQfKHcxIAIG1a+mgvJCVejiOeIGUeVGAA1BDbvLmq00s1v1BggiDU5Gmnl2RJxZ+8CQsWau1LZgaHNRJGgZmJkFwFiyctCC7X8uXCubl3wKSE4F9CECmZZY2UaOgsoRXx8c7NWQfBkMzS760j0u1TXXNQv0IeDFedRw6AdL4jEWiMGgcnAMZjfSAf9NDbwMcuaBPGknbdZukqC2tQteQUJZ9+YkyhxzUmtbSuA2ZysQhsH4NmowJ5JidHX0ionWuw5XcFgYalBlZhzDTsQCdY039sswXRaELCLKwVmzkbZNimdsEy5fdal07sIdFA3jgdTpjQ/OzXDnPmXZkYAuaCBDhJZf5AsnJuC+fQH5tGcdACuJ4XFTUjNXyu2ydPNWevP39FZ6c5nne3BDrAPLchSAAQDwp/Wx/f/FNAzWqw0Y83TgpLFo5BN/oEQGHpoiRL+ViAcUm8/UJEKNCIoQ7Huw4r2uVYrFMEvEHezMvWyBhJw4ntd3jUBhq/FpOR2VjedrBJZyGxin1TJS7rKKOsreJxlWc8mExKtEfNqfeJhURap6w2C7aNBBWYspeZuq+ls7MuXUBnp4GfO5sTG92po4Fo3gvEdo+egvOMuZRdKzJHWFK8Gh2VrF/1kHahbFfe2YPcUOnj8rkYdWh4SIgGpQPG6oRKtAn5g8E+y/tY3UrDM0LkxUqyg4lHEDEvNJ71QP2sv4RCVrRt3MlM4rJRUnZAsamXpUG88SJY+qg8i9anH3kPSoo0jfClTZXw4enbDhFD5xynz1f5p/fARKkAJezjA2HY7t4oy1cqAtKKKfG8V501u6/SZqeOcVZEArOaBaBgbSkNOoxKeQIS8aatCwG/EodsqSUa0GDc2dOgf6cR2I6zfL8oeB9HeuFlw4KqwmrWHkQhMKpJmla4xDoANnxwEW0dbDgfjOoHgmPkHY+UIpi40l3ysk3IQNa8kqk4xliB9YS9kX3QrixA1LNPkLC5PoCPoosTGcQgshWDMirgVVqEHLN/h+kOrSUlzThFGDuRBthasBN3SqZVdVtiO8vjdN1BNGRdVitT9LVikOUy3DjxyKRRRZUg8BgXKC1cUDqeI21N614NJUsIQUQhKBBQfIvh76TBXgLxRmftt2UiZsH0Zqm0R0YjycQYW1iZybS0ND6hNCFhfP56OUSOav2yG3dRNtkt3pqnJ+QNulT0Ed9/AYRbVlb0P0EqU3TQhfxxH/Huy6t7+cXtS6T7GmKJbvvxu36BJm4FSvenmhMzQQVVCRULGIfE1nETyzN1nmM3htKAkdEPgH+0kXdMRC2WsEUVnaxcxJfEOk7uQDJlpfknRZw0tTavpPfxrg6xfw0xcMutFWs/E5mYa7llVpsntPqQF6Z8bYv9ryxKEbCN4B+Enq2Wcsm3FhiNlUdp4skcRhidKiETCbdLnoZYPiQQyghIbIKTHjO8VIgZpf2tgDjIlRgJ++QA3Kc4ijwomwBUwwCuBR0WibVqJAA4mcy6mdwEeCpFG/A79TZuFCM99oHyzZq7zxIsTAIWdFo0MtsgXuHqssiT8nCHXBD9zfi8g3yyn8PdLZlUMSmSV5UqByc/vYU1j929IDwZgSt42e3+TysyYcOz9Pwnk+z7Mqe0hFrEmkzH22JMR6x17R0OiwK1sFvOxt/46LHrPfcVgMGPeMNIWkVsyoIiQ+MGZuVklmNV+E38mBVScAnbM5XCxxKoJEkvox/bkVDxMJ5ygOJjITrzaenrMcSXPm4cfXlBAsXyfOrtD3trYQpEyIyaIv0kfxEsfa/RHDuxk/EvfI5qVAuaqHqMm+GUPPuzQ8AkYdnUHs5liiwRuK6JIC1ADlvBL5f8tcxygCsiV36ILVKNIgKBxAVUyFfjPGZbLa0NG7CpecAAQHZXEbCljO/f5fgfM8omEhKTNaAJSeSkejHkuj2gjwmzUcBVKdlGWArS4Qq4VfC6QCQfBEfw7vPxtgLQoLx8mP70WAlmBrDNAAgcL4QDICYNIdPvlLBOFvawvP7Q7P+eDd6zLln8iYgiZeocIMkkDFK1CokWD8j49+HpWydddJGlkTbLmVrCUDYocb9tUK33S1z7VZ+dbQ4XTwGBFqc79SSmOt9r5hfUbjkVVo5Ps9ISbRkTu7wTW4xx7aoUvcmXJSiWeZweaQwfRz9A0JwKU6bj0c5cHhBnVX6vQLf/n3CAbhVGUd7IyaMdGkQFC5jCcWUd9hGNYPwXttg5JD7QodyVX1mW5t/s4ZhUftVS/uL7Lt9LuFXjbdsoktqRYY4KI4NvGMp4GkqqCSGZ8A0g4mgBM6dRIkIU+TcZN4mCUvfZFaN6PJlR7rUGG5A/jdYBSf+aTJuZXv3hsNTnjqcJYaW41cyuc4die25IGWtT5OHNqWJUthdd9ddulgwm+XGivmZ3ULhl8hgEg8jSN+PHp0VlbCpnGY8TbV2J3OxrfF46zzAYLP7CbW0pCn4r0dKEbMxqAdmIrRbocz2D0BrpWNstplQdvtdfDtaoWoGkaNDLy5ld5YsiR0uRH2E16YiSoShF3jLU79c7EgSU7BYRppuXOTeiWgu36m8rryHqQgy+H0socRSZ8ptyFwMCygLHZFZyPtnNhkj0AqdYQbVdR4nfabcTrTqHIGc6WyQJQAAAittOLDIaS7JhTo0NKZfOJ9NfXtN7rjZjmV61CdsLht7rP2yWwZu8FauKTUp4TB8Q7xT1T9+aWlIUdCfPEOjwLDuhoDbDQLciO1EIl+Z6t8JpgKMKVJdEfypt5sQ2LCQwJL1I2Vwaf4lDFYLAqHvo4PrPesDz/7lKZx+iQ4ajcJEhJzAU4ZwhLH3MEcZ4BgYWBAtjOU/WIMdAYiGukvmEqDPFYct1ibpF+TkAD53T9OAiX8Nz8xA35rIbFdcChUIPYnCy2tcdsN/b41skU3a+d1jSVmBvnGCdiZjOKhGOCVC0VNJ5od+RbC/Xy8tkxKqpayKYgiCKqmbpfqOxSQECOxo0ERAcApLws5L4sd5KGkfvo2NkzSVzS0jaHOEAJtVVszzje4vKG7jfUFrMgfmarcjFmxcT5CHwmvjvwDMh6/NvsAfiyUqNKDo7CGA7tprFXIryFIhiLfwmlxoKrDPQ8boXEwv5GbuoitiXZ7NnXjIwJcdFgIoETsEdot4iz2xgqQA29kqBlZJe+eRZMlOjTd1ILK6Oi76GfhoEiZyeu2sgQWdn95wREJQOK4GeHEDAXozC8wsZSxlP2APEClHXNojXcXV5tzfdNi3wYoT0GBW7PmPlOB/2zURNdbzoKBJBMpxIXHoUmDTOdg+AzPAhhq8TvJpnsZyFAPpBwLAIaGhQwfxxBqIARXZdBC80W9qGDq/E/2FtS7CERRYW9e+JSUFsSDbl6DTsPyf77p0KC3kQRI8CX/xxEjUosiO/VhZhs/gsLsybHLQs4RloTvRvHLh2BUNI9/HmvLjwU481hJxQ/hlQKgwx9mFyN9uvO/hOmikBVsBl20FZlaneFT49oBBidRBwuLtZkSyIX/6WiKQQ87Kms1zB8qV1g/B2BfuV8GkP48sIoX/XyvFHP/IRKZGCPJC3KkPj/7DaFyGQN02HmZs440sQNB3kgRC6EfgIjxcAUu4lI5dmwGhnlQtaz9HQOItp7iEEM3W/4Qw5wHm4s6QpUM82gYY9sU2dwgh+ZGGczbqaP5TpDwygipkvqiLi3yp5qG2Q77zjm2ufw7Bv/ca7uqFh9TjjivTLRkXYYa24BHS18bMa3nUj+5tIHwVaafCm236jCQIy4ku4nQ+fjCcVcU2iORWoU0aEyO9SsBSpPqDkJuArfUFeRCKq0JNR/IhCFxYrX/EeBXx6vpDnOgO2xz8RsCB/9Cwq0b6C5iFhh2uFTj4jlmWYXBJF5yS+wrWvhsc4cECyockwZTMCinCsAybJj8Allpn7siEgXlbr/ar/weQyLmQ4s9MiOo4RQ1IGfawYQWy8Lqby3eGBQoBKJjjasuXFNxm8uVV6RNhnATPeLIg0OS58kh9t1vlw7AnPeYjracbJDsaZ0iw69SglpR/GfyUWQr8OW3eE4WBpO3wJSkUmJXdrytSWUEGoIvJLiYGcYcIYEthbJJGROzGibLGuCLHQHpSnSKoqaODmC+mjIWLcn9aAyYxm/wIqRkPiqxQYxFASoiwA6q2gFEy7eAshNVFs/cdxAKPicW5Vk5VD6TZZTB3/F8RCFtdidDl4crW89PZicoGDDKH4BNJ40L0vAPqvvzQAutcQm6PIBRHPHttFAUvkaToXA5JYJn7RmCE+KlZ7miENHwxVHJmakiE2l9SdA61KDLsp6DJ2qXslTWeb9rAAtC7Ee0M4SlWMX054og5WH3RLfAII6wgiTTb1qcRVil4Uj+Ng/kMEfDeQ5gEQVQ5o6XaWG3VUM/Syh5MECX8GnTywFmDPlMCwgsO1bRZx7dbvCFkZeAs03aSpj0nJK5Ro0pMQcTlQON5rqtfsgQBbZQUCWghH5iZx032IkMQTYQzkU1g+hI7DIlTkO1DJyhJCWd0DcGsRPGyRUSAEguv0gRjQnU4/QX83iltOB1HlrpDweXKBt9v0wq1JmHBDAPEknkQcaJv+Ueog/BITqtWBxCCa2A4b8PGFCHn7hEw0+n8a5uPj7kTzB5SfTzsqWy10oo7GL5FOhp011GhbsC2qey6MU6hzTeQy8h3FZ3lyMFlZUqjNZAWutR1oPPZw67r1juKkqbpPzM7cbXzqmtkUI0+oLl7b3ukSWVtH5w2GUxCyrzM6QHKCIQDJE5zzg2mSsMYFI+FAiBi6Ag3BeCel7xl1KOSyUayE8s434ORHXnNq0P4mEzOg5a1v6WqEPpPTermoJhPc4UVDqa7W/womRuaP4ZqtMlLkIm9fFNwWcz08NmyM8aLCsAbT6XHSRmvrC6xbvod/7y3OYN9gkzff3xH7C2eF9f0JWxpDqpCJuagj3l/PJghaeD/GoiB16lN5IjDV9Tgt1KcGCrpUKT3SuomRhndHpdiMlXXgze+Pj8ccdOpkZv13h6zcj3tdSwOJAaQ2QXrtJQpIORctYBL6gUI5LAgKB4Lol6U2bQiTdJYAosiyh2kKYAIlQPaPz7e0wcw1XHvBOr3jAVFuolfdSo5/+06ohht/Q1ZAx+3NK68Ihl5mIXmyGwfvKVBvOu4JppOr4IbeGkixfsTIcNCPSG15kk7lDyCCAaGHT8CuFHAO35EgNYtcqtUJrHpbAnKCr8DQK0rZQesQTMha7n+Fzy1slJ/4bqjK4D7zPbXOVADTfmwUahchf5GrtuikMmj8dylD5E1FQAuE0e+Uq3MlWOV3J6TiFBnrTqbcC5UaZZSIHJB3eeXad2CDaQpfr/IeZt0EzDbBvLEDJ/3xSBV5ZGKi2xVKEAXnoGhgsgbu5TBpaGtjSY2pdwXJK/6y5kysN0K+CH/8A4C0MjfaLCDZdYBq4LgaXWkVS3PwoQbBvEIMefwB6LpvwrMYDIueKOSno5ngdaCyyZdSzMKLt1bnYlsWzCfnDf7DEUAlt1e9mn2FDE/c5BPovRmE3poX0PBiE8tBE1Myl1m5kmh62ZdxGsA3j/gN6bVLZOGkAN+k009te++HlzQPfOlBI2GFiTzWcC7ntYTBBoXmMdMB6AEtk3asYdWfbt6TOjwfwvB7h4y5CkyV00LKI0SMgYTosfTJvPxuMo1RO0skRGPlQS1Au4l10VYjSDIMrSWJ/UJZB6tiUJ5Mkd8lQZ0m6nCpyWembIERaZHW8SA4vKYej9ZxpC1RU+RVEhfkp99ChfGjIX1XUI98uvspRzQMW8QgohC/z2qNVd6Sc0nNhErILxFHTWZDdRYG9N75yNkmm3bMRJT1drHdcWx8C7SNQqmHHpTttrtoioHJsC38IqRLML1ryswFq0kQHgjjOWRruOSs5GNR5P8lOoFb5mwXRG1jWgFanxTr6QcMmSLxrSsQawRSTqLMIp2CQEq1RgzNOgd4bTrs3BvBT78yWMXexnbtiLPhQ4BQfB9fszApbSOH3rNX7X2aJsGfWuKqGZHqAuI8g0V4hVEFsN48yJyWLdrSBGVpuQNFo77PKIrDh5RDETYWskjFDEoraMBi0WHJVOwZaNzYEP0qkVDZwQUt0KIPF32dq35d+h+GpzOCxkAC8h/nJ0/hvufcF5CItOz6aL57buXaasltGZpVUTD+x8ZXqvdOr/MUZt6C+sRN7RT1ks/GxUNvf7dMwaF4vtS8MkQp4xJaMQDyet5bEWU7cyulEXit0lm+sastK3pk75blwIKDlAA+WHILVdyEb9YAH082Y22pwJD5rFn/JcRrAbX+5COkG/aHe1ImHlR4MG/ZJDZwMaB1W0APKTTr14KKVVGNeuaHlWWEwRMBYscNkYkSDEWESswRsTx2TSEWOIFjVqulhD7i9FcjtLTh1ppTR0rvgVV1EXOlV5iR4LI3VgcXfhqoCwmPjad7pC6DXyHBYoloTF2sh8/KFmoSH5lHK6PcsEEO2kEMq9sAflGSRp/hhkoD4EgaP9eKG2H1kRhHDYIXJoearBD7ReSRxP5WcKzECLNbda/K0LZ8CmaON1H2yDTCYKZ+hhkNjA59chzLLf5tc/BMRoL9Zhlkk17qPSxk8cl2w13ReqBOZpCxbkDIC3IyHBgBQL6cObI6+JNy/2grntxgJQhNVmTGo7RhMEJSJ9sDzdvNJVzlU875eQBgNyiAtA9sM1dIvxJzb0YaM34YNdqnDqRFRun4E3OJKHa2FVfyLAe0sB8NTTAEfDDvdEd5YJV/uQO6TNZgqPhqCFMXY67zUz1U7AMN0kq8YPoEGkIJObORnMB0mSXBAaCG89khCY9L4oGJCPCCl244CIRgk1YqXd1BlbxP/7P6KnULAp/bVrMB4IENRbAx278fTiMQPc0s6sM4FKcAQ6kxugxhsmexsYEam+uyWxwkhWAFQVsdeRL2Gp/tU+DcYdtvmqXQxpWjrQUXgWaSBiCpaJL/Iltp5QqVcGKYjXDtq6krLJW/yZWNmNMgm1IAFHbIsqiYq7mvtgEM5JPZOMmLxwqO/JCkcCAmk0TSQO4Q12+2MtMc8m8QNz6wKM1eUmHNLJcZUNdPS1m3JoPKRm/DUEQZGX2H+oZgQZuaa1FyBHuTk3cf6xuzbAHkVJHtM2dxyjgQV4QRtQzWLT85/Ubs12fC3t1mGuAjv5Hlccnbk++r1BkRfQEJCA7kasQ+iQqKnBAGRhvkyd7TXWEJWjK4gJCbisDA3o3/KYrjOXPbIjxMWhbDelaEpkfmpOmdUh9RiC5iz6A0bt5nISMz2fAQhhKN51Llu/VYo2IMwRxUOnAcvK5qCKWNYX6+lVLeXlGUz4a3G8pAJsioEFdXlkhh3yLLR5Z/1i2aNB/kq5GHEEJpekmYeEWgyfjWUeUhqN/63FKFQpSJAx6iJBUCPr/EYjGy7uqbWEMddAMRZ7ImlC+wjD0UWShGRMaWb9AfYRLMLwF2qAcsrw3FWnlBAOxQ2Z3k+w0mCsCYtoMHB78sYvpy8whKQWw+4uQhmeuIIP77rwnIJZgjQxb35ymoYBuBJkz+Jd0uHIpFMkTbtbkaWHJ0HWaCIRJgcctHbQ2XTs/JvbKgahTEPppTLqjUX804vBXgX1ARpulcWyQ0BnSZa8uyfXRquNaDDTd6upwYcOF2T9AHAgV+AcOHM5X6O+nHwdw3uyRzjJ3PUx/+faGcXy6AqsiaAle1ixE1BWSYTlnAKIibLDhtHwctQ4Msfjw/cLIkllNqgb5CH6YQm6Z00fSQyJpxYSWDszSJkV191BBNTP/552lkFqKFDgiRyErTs35EL6m+LvFX+ZyaBUo+K5P4LoHZSDoNMbQPjW0GLJamaXa3JkmocOIbiGkrbHkuoQJ4NNRxhOyW7E2+A7sm+0MV2PSCA+J4d1GSySJXfzm6oR3Gxcio/4403m04bK56Kw8OyyKIzpXHytzKWyA3gNrgY5G+1FL5ciJWO1O8UvrNuoXJ+ZguU5KG3F3qigaA2ZsepB+7YficSRfG49WTYQqp0AjqqlJjg+QEPqkJD5lwxDEZosLa3hYt7ewPEN4u5+EJkg8T4cCGzQqs8DY+6Mhr2emCaclbTrcnJnjyoSvBu3wWoWM1C/GGYp21Vf0aUcnB9+oLhxxldUAN7c/iiWGuewg/seFy566/6GaW37EKJ6Vo2mEkIS6ZI6Iil4TfX4n4nnpsh99DXyFl6guIcSUkzFDuof1FQGO5hg1aUr/Y08TG37FbEqsoKm4oIDYZRpbZZm2CzlvMRn9rAdgLyqxa1PGsDibatBfVBmVGORA/hc99KrAZ3d8K4+qvuWtmidkQJly2XwDg+Jxa74MDM/nVMG+PhQfDBqcNr/UNeNTgQQwWnyKIEYekk7oXrdmWBYjdqaTVEG9Gg3HwEqot4zlnrKSWE72y8Fpxi7e3Xg4jBMEzcUoOXNL9ciWt7MLgj2MyJqNMMgDpQlrtszi3cdjZKNv1VipVxXfe/R8Iw8nv46gIhM0nsuk9ID5EivFae330DGc5yQCaI0EhMB16KzhA05p+P2m4OSatUIxTbPlLmMLggFAJ0svJd5A6R0HEgu6Len7fF/8BEqUe1e30zzNVD7SWZKAbC5UTsDEmU1QzE2ZxKGgngNURTF2DThFAHuLfVlW0rkZVBrFjAbFiGgYoUA3ilQIfY+Z+oQF6GXacEyyTq1N439I2bHbjeHmVILXM8pOSnIVJLMm+cLLSs9EMYgteUdxwfcvZ8st2RIjkAYlATLilJycvXL59gSYYExy6gEPCTxhlNjJVyi+jhmAVZbvyMOltTvH/EbCCvQYx97m1Yz4oVjEq8D/5Y+W8KEqH5FW64/rr0etKzWgSrX8P6HqLPITISZcV9zEdIOOCVYm8G0mbKA+AyC02sNyJte32YKLBQXUvKuqr3cUKJ2hMQ/vvzHfXMSRy0APzOpndm7px2UuAEhzPWBpgDCkCptySHMYcj+S/8enHaE1uZeXlXvRp7ZR0Zsxjk2IvPRHjinUml0CMwKF27mDKzmE/5TGVMSQ/raQhJar63pdEFNfLkC3A5C1caBQKtOiqhPEDwRbEwLa6bDN3vPJch7Rj3IR75sw9WE10F2DRz46Lj/l7so2TIDgRvhFiTSJ9zURmhjig1u4BG4wpLM+9kqsKyAJe6zJnPFig6hfyCjnwOEsvqXGnfuo2FJ13RAKXwcT0CfD1Q1GDZ+bnSqvu48z1ZVRsBHVS1AGDjWyotxfbxnM2Fl8NTxk6yvFVkX9JrTfANWolAKRMxtvIrIyiXVVMUkQKO9eD73lElfvJJUKBxLtfUQgX5Mt2XxsJG6955z7yDYhkMDojksNYuBR2hhMY4cyzgM+KJaHp45GDLvIubX97a8ZQ63/JdDCF9OhnkHlxxhAFIGXaGCr4ZQHAz+t4zLypNKMs56hkjwc+CXYUG8oBP6fSAyytMqnX0fDRYnX6vCAKt1yvLAUkpvzH0YY42cFXfZbCDFpKNiur2UpolQKY7PhVpWoqYByzWQ1IH2mEocG7BYJjOPlUAIbhrYbMgyApvrkFWNd2I9mcg8r6LdEYyVDXdD4//WRIgKxI3K+GogJL2EYkEEPJEankD2ok/pDvtuKDv1VCrMJhZAyQX3QcNjTZzt+rBsjkwXwap82vPkGi1cdG77l695QwcbGWA7E0WZQy/rSaPsnXOFTYL9SpGx7vSGESenpUVXlk8N13If/IXVL23XUB1AyWWFsnMdq2D6/CTkQ1X84x6+BQaExRzxOeV1TeMuDjhnqSNt0nANZ3G2RHmGLYrnWH74M5kbqnH8Po4ASFgIMuARSVU8IQTR5VNVDrsrdhupTX4x9OMPYbuohvkshiHezIhTHeyRtyV4GfHrOdH/MXx4SqwgwXZYYCJlbBNqjR/1EtLDb5bs4oAh4BtkSv2I5RQ6AZaCnGjJJ3E85GLA5WQgnId0IDHc/5a+fEh5Q96l/hONmmIALkPqnnVK/8lYbrooQE5XJM/kv7BwtdjTOog4cMeWtBjeX7FevXc+PFFM+ZThQCXhl7W5H2icc5B6iyJsoSkT1Pbs33I3I2kP9c7TkhLeC4w2gaGorQmg/9BKLBoEiUcS/hH31nwpg1MjeIC37gfKO8yFdRkfVAUp4FqcRZa9AZXijqlASjoKwyvYWCM3SIrE/Ktdfi1LZA1v8rMR2I2GrOwpTCEcLGEBiNZHz3Yosg240BlfCNew1XIjfHWc3T4KhlFSr9XxVv/zyWx2FIPS2c8GEWLIWZWsBX/4Hx+9pZ78I3d9nC2jNIOO6QxYLyLoWWfezu7ApQQKKsHCrU5WRgDCm8VA8xASEh0C5OT8xG88o2tx2Yuo08H+Rx1YxBaF+0Limh00FnyFmVrhiugv0jnQOIo5jWMn6erkWmoDrTtf6k3WRrdGmGrR3Fy8D1iqHY4acweTMne2CDLKgf4SiS2AJgxtoCljrUNVz/5HlblplW2nOZcMbRmBcMvb98isDxLdlvvyvvg8F6bvysotjPwoKt/2cKOTCccXoVWpTrFzWPx4jpC6xeRhiH5/hQscgkFZOz4skfAAfCIEfLnbnMvVtfrFtw42+ezkYpml1pp2YDP/qj3wbrRidayufzhm53MZGlRt98QKXaF0XoFCH0WdIoQ2/xb90MYMRZWcDmh0kd26kA6Lxipy1DcJnJaczeQlMIcVZ/7uIYBIFvvSTfvtEB6/sYbB3I3/+tAeOl/nekRuckr1ReWmuRlBnc2UKgmPe+/PuUNBfe7CP30V5KQQwF8xnSyOSc07rR16iP1kHFVeWxIyiQFNyj94mQbGAiQbSlnJ8iopI2WCawMAkItzBp6lVPGea3KMmEUeLNsTNipDtUDHFuRJeHeLVZGXvCH4MPSXbs+SmKPV5ldKhGY09FeEbx8XGZGmlBXl+DEMqkAiUe2HWbhHoKc/Fhl5w3jK1vZOf7IOYETWXrkpNW8ElRNTmPdvJmQvKqWZb0nHzGREYc/+R5OZ2H+7AlAwj4+uAR6lE4Q/PJ9gC7LWYvOYUfzSj9Jec4LtMJk7OyzkKY2/buWYgcoJE8yl/PxgepbcCozye+JrEthjeias2KkSXr2CLqBQo7XHOBAwR+GyUJIKzwDy9iUcWDH6e8C9M/rHgKuYOnDlCKl9ELClzAbGIHf4RZymEkMjFFExlNXcNBabioSsffHkNlmoRvNbUSPSQK85P/z2twZ67d1MMGbpist+lXMCvDzKZl6RzQTRAgA75Jj0gAO+RgoFIkrFNZDRlcAc69l7DPMnpezLczCF2W/mBz84AypHa7pghFa4KlMs2zlwt0AJ4vltTOzJLQ0fKbp1RLsDIEBupTmzzyxqVGr8ijKtLpACq4ad8H/SURVco7sxdnvkA/apQAXuGElAsLvf3EBGZzxf6NNRiJKZibuz95jBu8tW6F3NJrLsQ+NowBRGQu9pl3SweVsclPig8IMSuTqWq2kfsZsMLEwMoIW80NfpRTxcS2cgkMJBDrlRp7qMIHoc1ZStRq+YXFW9FgPhlAlnAWo3CErhblRPk1IG9W/K4zn8WWNFVA7mWI26BhKvurbTai7w8f6cFCD+ANKCG2dM2BkrJowrKqY4oxGGUsvdLgb8UKdqGrWJ7t/d2ySaj3wETt9unHincmbTdA1+pQZR+VeriTpAXJBM5OwDUNlK12ke0U10s+RdfgU8AHMh/A7i0xHyGlIcEAoiKDD4PcGQ+A9lJW9psx+xJMohipjJ4v7mVxP6vAOgKkjIUKDaYHWcfhSTtHQhRbN4SnMX6AAd47cHhHuvt/e0IpZBwc2ohmC/tO+DYg47qfvPhqsUs+glZJHk09iSdxTPBVAuFDuIdjpjc1+Cfi8Qnb5JKZQzaoGkrMZKuuVoMJrPW4UCbqtpKYzbU54p/tXUttflyGnY+l+Y6nYNeaZFgBT/Vq9pVLYwjrBInq+UAnziOL5VJmVxgAkFPrnIGUZYJUj80n1Lp7M77nrWyGumX41LMhz4P7g2O/yC0YMbXzPZD/StGcUqXmDFFiNoSVCFXGlBE0QxjwZh/+aI6dbPEyI0rUPJfR2DVDdpnLP61UHAWPV7+IhF+urTmO6qcAPW3c8UgqwPV76jxZlW41UnxpU2X69D/XLojCnpBx/rnnt5E+nH7Jn/6vUDnzntChuRChtaIgy6GXWd5GpC/LX1N8bWY4oUHF7ayvT2hpBRyeTLS1Io+BvLzgKEB5C6LWvejguunp/+IO9p0THE1s+Rhss14pEdcwDRro8zbRVjVV6ZjRvvh5JDBNYPoECCwrixPhBPck0zZC9JMWPeGk/Bl3bXA0dGQJeqkCbtNQDzyAENsiphRRfTLcAuMt9I8FHb26syMF8XlmFcvqG+wJ1rMZfs1HmM4bE1EM69J2F9gmQjZbZtnmlbqdgkFTSd2jWg3P3OXXGQUTO3xi9X0qaUh5eP/RNcuTzmhYRhcSFNnCghQ94IihJ2/mw7J90/y222j785Y6qhEQLH+VZj1jjKLkUg4m+61PEFioomdvCINd4hiacBQ7pH5jwLAbd1Gm5ZvzUXI4r490cHUqRCDkrEwF/aoDArfrA4agMM24mI5gimqHSgkMA1uD1f4VCTlVXLZsqk3iwkaNRUQLXXn3j87RGfsS68NOxEThQYas9DKy+1Y1RJCpy3PBOy4zgaP5N4POragQHalH/SM1d3aayv+moEo4Il3QXmm/W32VnnmO4i53Bmz7stQeKfiz2NXE4tQZVShReaiEVQq9AgtkaOVibpKSgmGxnezdPbiXgS7wIPeJJm5NKv79/VvaoCIyvoW1EGt7ZU4vwsIX0xdq1y2IgrTJmN2qdIzlIQKodhPtBWxQxlJv4MHd1mI+mOASbYqlGL4nTCnGLe+5almWgOjW6Kh8Y3BNZVPVVvWPlwPQWQnrOArs4Qe54Ifw/vyeHBrHUkdDPvbZ7mO7uPvxDJyNSJI6K4vE9tFSEDMl5NaAQBpF3HFV4WtApjyasYIDpZ3XRqLgO7GztZhhe/30zcSlo6pwhyCBCx/gOEuVN5xT0qlhGRjPTIg0MipNtJQf7CZ21FOdyW/Nei95MpgCKkCROtBGSAZzW8orjYBYKLbbH/Ipvf7QJcArkUdYJ8VHA4L/eEUcHdxXOt0EBNGvhSCeBKlTtDtJdhQBzXsJ1UxLvxgzFTki6iYEEXHUeoxB6Nl12I6xj/DhidIp2ksUeTjX9eny7wdA61gAdjG3DjYuuWrlZA5wA4G4ISybs+ZawjuoUyF/Cwsmcbt4QEPYBlANisJlaAPqMMtaaWoTE4lJ+WCNYnMHepWd2PXakGO6XkH0VnKtPkjFC+AUXghnVpUrFhbA9ghRci/y/Yo7rkjAK6mst2tQy3B+Jf7LWJbTdhWLQv7hFOKMgnenKen5HmdRXX4F1JB9EexHVvmpYnxZpLf2iET0pktDmDtZxfw3Osvn8HFfGI+acP6HHStKRfgKjGTyDvILvxY0VbqQrcQq14xoYTAw1yty2AFZFKZjSUGUwl+WeeEuHXutwk1HNYxF1p9t0tmkIKxy5UjGUwyaGVuQbTgvsEfRBsItVXifa9EgmPUJS42sz5QELjB4tVCCzeuTJQsMVbXtpYGkyWtbjueCDx83C7kM4yJy103IWO8GbA6KMw8E1CUpFGbofVGC15BqBYAtDUN5mBHuXMzSlTFuHsRfIKD2K23RUkI94o2OOLiusKMQQaAiDsQKGJhgGuS15SN8e888TCk3YJqm+csbqEnNSAjJ0ZC25IPkQUrYPVRCIGq81NqGji2JXTmISjjC/Wv1ODllyMtj+joYicDVH1sxVNGLuxEa1D1DDzaBsu6G4da9qjhEbmRIBa+mjcuZuwYh54ImU9Rph7ciQI4XKJYEU+jpkByf+HAaOvESZkhh2UxQSf5qbpmB1Pe9EobifSazDFmTgjZuSvKTEghXYAxxeKwWdID076kqcM7dcgIxQoVENZYPC9zgHAP4iBLZ8LjsQ4mJoMC7+5xkKq/v+8mHuXECWQFAeqsf20d6EgAvUXYMeGssyq+oBDyBNHSelgdmB/rnNmxx9jmJ8gQQ9LTHNbOSQb0/3xjhPlHbANqyBYQYCQwbqQH+hakk2wJjtKTdTdBS7+tBsMW656kQxFQUtDDehbIIwjHuOMqVR/k1rFn6sI8guPY03EeIK7T16vV1twvcOHL76MCsQTTvhR0a/inxY7OgK9Utgal9vHDY6d1f3AhLP7Y6aUq8s5aAe85tqKkAqIm3nfHoP9ggz7BG87wafhCDOiZISsz5ZtddICzFJGH8z+AHIjUA1lYg+JL0AqhFGXqhM6abB2/kewqp8Kt5dmU5yqk9gKGxXq7zs5gSPOYj1RPDhgY29NYjh0Utdc/PnqvLEOH8B1mRBvDS2IpUPlcBf5lGAiHjYRuKhOz/Wunc8YGf3EacC0R6vA8wgsQ/yCnZ2SJLePScqTC3EWOpCQBCnqTxh9TbzusCj3RdNqihJxNFryeKMzBogjZnC0jjLSlqQxnDewjuy13uvdjCkCoH9NoFLqCLQlp0yTAJszTMhLSj/F+OSDkh/TpOELbKHLaemtcpsaNpC/qoHYqVrcf8GiApgN7QNNZRj70jbY1QMI+T5/3/oiLE1YvTGOyaeZ/WhirYsgz/YQAwUIIuufoUf1KdY4IoOJ4MyZDsBIQZJax1Ij2+6m4j3KIqHw1hIhf5U4v3jxUPdSPgOwRff43jBn2AOmCTNdL5cIpYBVqJrw11EIBTKfNxyQJD4WlFVVaJd041D+JFZtEEEcNXAUYu2v/vhChhUiVdTGhHspjGJ9owEFhqu8JIzTMG0uLWqMEEsAxDAqAuAtE1AQifHBMqqchTB+TtqEGRdhkRlQHzii5Jo0Qk03/e4fCbc/emkX4WHmUJfVNzdZlCPtMPjsuH2CGWQk5O06mo8u0nJXRaA2Gdfq0Po2SAq4/WQi0N8zOTw/yMuQ48G3DACwVyB+Z/HvDadrJ6Lrp8n/D6mA=='; }          // a function, so that it is there in node too, where the file stops at the window
})();
