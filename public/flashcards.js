// Flashcards from a note's KEY and DEF boxes (UMD: browser + node tests). No dependencies.
//
//   > [!DEF] Osmosis                      front: "Osmosis"            back: the lines under it
//   > Movement of water across ...
//
//   > [!KEY] Why it matters               front: "Why it matters"     back: the lines under it
//   > Stored vitamins can build up ...
//
// A box with no real title ("Key point", "Definition", or none) borrows a front from what it sits under:
//   - a DEF whose first line reads "**Term** - meaning" or "Term: meaning" uses the term as the front
//   - otherwise the nearest heading above it (or the note's title)
// Boxes with nothing written under them make no card. Code fences are skipped, like the renderer does.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NBCards = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const OPEN_FENCE = /^\s*(`{3,}|~{3,})\s*([\w-]*)\s*$/;
  const CLOSE_FENCE = /^\s*(`{3,}|~{3,})\s*$/;
  const GENERIC = {
    key: /^(key\s*points?|key|remember|important)$/i,
    def: /^(definitions?|define|def)$/i,
  };
  const KICKER = { key: 'Key point', def: 'Definition' };

  const plainInline = (s) => String(s)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_~=`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // "**Term** - meaning", "**Term**: meaning", "Term: meaning", "Term = meaning" (term of at most 6 plain words)
  function splitTerm(line) {
    const strong = line.match(/^\s*(?:\*\*|__)([^*_]{1,80}?)(?:\*\*|__)\s*(?:[:=—–]|-{1,2})\s*(.+)$/);
    const plain = line.match(/^\s*([^:=*_—–]{1,60}?)\s*(?::|=|\s[—–-]\s)\s*(.+)$/);
    const m = strong || plain;
    if (!m) return null;
    const term = m[1].trim();
    if (!term || term.split(/\s+/).length > 6 || /[.,;!?]/.test(term)) return null;
    return { term, rest: m[2].trim() };
  }

  function build(type, title, bodyLines, heading, noteTitle) {
    let lines = bodyLines.slice();
    let front = title.trim();
    let generic = false;
    if (!front || GENERIC[type].test(plainInline(front))) {
      front = '';
      if (type === 'def') {
        const at = lines.findIndex((l) => l.trim() !== '');
        const sp = at >= 0 ? splitTerm(lines[at]) : null;
        if (sp) { front = sp.term; lines[at] = sp.rest; }
      }
      if (!front) { front = heading || noteTitle || KICKER[type]; generic = true; }
    }
    const back = lines.join('\n').trim();
    if (!back || !front) return null;
    return { type, kicker: KICKER[type], front, back, context: heading || '', generic };
  }

  /** All cards in one note's markdown, in the order they appear. opts.noteTitle is the fallback front. */
  function extract(md, opts) {
    const noteTitle = (opts && opts.noteTitle) || '';
    const lines = String(md == null ? '' : md).replace(/\r\n?/g, '\n').split('\n');
    const cards = [];
    let heading = '';
    let fence = null;
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (fence) {
        const c = line.match(CLOSE_FENCE);
        if (c && c[1][0] === fence[0] && c[1].length >= fence.length) fence = null;
        i++;
        continue;
      }
      const open = line.match(OPEN_FENCE);
      if (open) { fence = open[1]; i++; continue; }
      const h = line.match(/^(#{1,4})\s+(.*?)\s*#*\s*$/);
      if (h) { heading = plainInline(h[2]); i++; continue; }
      if (/^\s*>/.test(line)) {
        const q = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        const co = q[0].match(/^\[!(KEY|DEF)\]\s*(.*)$/i);
        if (co) {
          const card = build(co[1].toLowerCase(), co[2], q.slice(1), heading, noteTitle);
          if (card) cards.push(card);
        }
        continue;
      }
      i++;
    }
    return cards;
  }

  return { extract, count: (md, opts) => extract(md, opts).length };
});
