'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const FC = require('../public/flashcards.js');

test('KEY and DEF boxes with titles become cards', () => {
  const md = '## Vitamins\n\n> [!DEF] Osmosis\n> Movement of water across a membrane.\n\n> [!KEY] Why it matters\n> Stored vitamins can build up.\n> They may become toxic.';
  const c = FC.extract(md, { noteTitle: 'N' });
  assert.equal(c.length, 2);
  assert.deepEqual([c[0].type, c[0].front, c[0].back, c[0].context], ['def', 'Osmosis', 'Movement of water across a membrane.', 'Vitamins']);
  assert.deepEqual([c[1].type, c[1].front], ['key', 'Why it matters']);
  assert.equal(c[1].back, 'Stored vitamins can build up.\nThey may become toxic.');
  assert.ok(!c[0].generic && !c[1].generic);
});

test('other callouts, plain quotes, empty boxes and code fences make no cards', () => {
  const md = '> [!EXAM] Tip\n> text\n\n> just a quote\n\n> [!KEY] Empty\n\n```\n> [!KEY] In code\n> nope\n```\n\n> [!NOTE]\n> text';
  assert.equal(FC.extract(md).length, 0);
});

test('a KEY box with a generic title borrows the heading above it', () => {
  const c = FC.extract('## Two families\n\n> [!KEY] Key point\n> Fat-soluble are stored.', { noteTitle: 'Vitamins' });
  assert.equal(c[0].front, 'Two families');
  assert.ok(c[0].generic);
  const top = FC.extract('> [!KEY]\n> Be careful.', { noteTitle: 'Vitamins' });
  assert.equal(top[0].front, 'Vitamins');
});

test('an untitled DEF reads "Term - meaning" from its first line', () => {
  const bold = FC.extract('> [!DEF]\n> **Vitamin** - an organic compound needed in tiny amounts.\n> More detail here.')[0];
  assert.equal(bold.front, 'Vitamin');
  assert.equal(bold.back, 'an organic compound needed in tiny amounts.\nMore detail here.');
  const colon = FC.extract('> [!DEF] Definition\n> Mineral: an inorganic element.')[0];
  assert.equal(colon.front, 'Mineral');
  assert.equal(colon.back, 'an inorganic element.');
  const sentence = FC.extract('## Tendons\n> [!DEF]\n> A tough band, which joins muscle to bone: it is strong.')[0];
  assert.equal(sentence.front, 'Tendons');
  assert.ok(sentence.generic);
});

test('formatting in headings is stripped, tables and lists stay in the back', () => {
  const c = FC.extract('## **Bold** ==head==\n\n> [!KEY] Compare\n> | A | B |\n> |---|---|\n> | 1 | 2 |\n> - one\n> - two');
  assert.equal(c[0].context, 'Bold head');
  assert.match(c[0].back, /\| A \| B \|/);
  assert.match(c[0].back, /- two$/);
  assert.equal(FC.count('> [!def] x\n> y\n\n> [!KEY] z\n> w'), 2);
});
