// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
// Run: node --test   (from this folder; Node 18+, no dependencies)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const G = require(path.join(ROOT, 'label.js'));
const P = G.STOCKS.portrait, L = G.STOCKS.landscape;
const box = (o) => ({ id: 'a', kind: 'text', text: 'x', x: 10, y: 10, w: 20, h: 10, ...o });

test('stocks: 4 × 6 in both ways, in mm', () => {
    assert.deepEqual([P.w, P.h], [101.6, 152.4]);
    assert.deepEqual([L.w, L.h], [152.4, 101.6]);
});

test('snap: to the step, free when 0, no float dust', () => {
    assert.equal(G.snap(12.4, 5), 10);
    assert.equal(G.snap(12.6, 5), 15);
    assert.equal(G.snap(0.3 + 0.6, 0.5), 1);
    assert.equal(G.snap(7.1234567, 0), 7.123);
    assert.equal(G.snap(3.3, 2.5), 2.5);
});

test('moveBox: from the drag start, snapped, kept on the stock', () => {
    assert.deepEqual(G.moveBox(box(), 4.4, 0.6, 1, P), box({ x: 14, y: 11 }));
    // a slow drag on a coarse snap still lands once travel passes half a step
    assert.equal(G.moveBox(box(), 2.6, 0, 5, P).x, 15);
    assert.equal(G.moveBox(box(), -500, 0, 1, P).x, 0);
    assert.equal(G.moveBox(box(), 500, 500, 1, P).x, P.w - 20);
    assert.equal(G.moveBox(box(), 500, 500, 1, P).y, P.h - 10);
});

test('resizeBox: the opposite edge stays, the moving edge snaps', () => {
    const se = G.resizeBox(box(), 'se', 5.2, 3.9, 1, P);
    assert.deepEqual([se.x, se.y, se.w, se.h], [10, 10, 25, 14]);
    const nw = G.resizeBox(box(), 'nw', -4, -4, 1, P);
    assert.deepEqual([nw.x, nw.y, nw.w, nw.h], [6, 6, 24, 14]);
    const e = G.resizeBox(box(), 'e', 10, 99, 1, P);
    assert.deepEqual([e.y, e.w, e.h], [10, 30, 10], 'an e handle never changes height');
});

test('resizeBox: never below the minimum, never off the stock', () => {
    const tiny = G.resizeBox(box(), 'se', -100, -100, 1, P);
    assert.deepEqual([tiny.w, tiny.h], [G.MIN_W, G.MIN_H]);
    const flipped = G.resizeBox(box(), 'w', 100, 0, 1, P);
    assert.equal(flipped.x + flipped.w, 30, 'right edge stays put');
    assert.equal(flipped.w, G.MIN_W);
    const big = G.resizeBox(box(), 'se', 1000, 1000, 1, L);
    assert.deepEqual([big.x + big.w, big.y + big.h], [L.w, L.h]);
});

test('clampBox: a box bigger than the stock shrinks to fit, then slides in', () => {
    const b = G.clampBox(box({ x: 50, y: 50, w: 200, h: 200 }), L);
    assert.deepEqual([b.x, b.y, b.w, b.h], [0, 0, L.w, L.h]);
});

test('rotateBox: upright → sideways swaps w/h about the centre; 0 ↔ 180 does not', () => {
    const r = G.rotateBox(box({ x: 10, y: 10, w: 60, h: 12 }), 90, P);
    assert.deepEqual([r.x, r.y, r.w, r.h, r.rotate], [34, 0, 12, 60, 90], "y clamped onto the stock");
    assert.equal(r.x + r.w / 2, 40, 'centre x kept');
    const back = G.rotateBox(box({ x: 10, y: 10, w: 60, h: 12 }), 180, P);
    assert.deepEqual([back.w, back.h, back.rotate], [60, 12, 180]);
});

test('fitZoom: both labels side by side in the width, within 50–300 %', () => {
    const z = G.fitZoom(1200, 40);
    assert.ok((101.6 + 152.4) * G.PX_PER_MM * z <= 1160);
    assert.equal(G.fitZoom(100, 0), 0.5);
    assert.equal(G.fitZoom(1e6, 0), 3);
});

test('pxToMm: at the zoom; mmToPt', () => {
    assert.equal(G.pxToMm(96, 1), 25.4);
    assert.equal(G.pxToMm(96, 2), 12.7);
    assert.equal(G.mmToPt(25.4), 72);
});

test('newText: centred on the click, on the stock, unique ids', () => {
    const a = G.newText(P, { x: 50, y: 50 });
    assert.equal(a.x + a.w / 2, 50);
    assert.equal(a.y + a.h / 2, 50);
    const corner = G.newText(P, { x: 0, y: 0 });
    assert.deepEqual([corner.x, corner.y], [0, 0]);
    assert.notEqual(G.newText(P).id, G.newText(P).id);
});

test('parseDesign: round-trips, drops what it does not know, clamps', () => {
    const d = G.emptyDesign();
    d.sheets.portrait.push(G.newText(P, null, 'Hello'));
    assert.deepEqual(G.parseDesign(JSON.stringify(d)), d);
    const odd = G.parseDesign({ snap: 7, sheets: { portrait: [
        { kind: 'text', text: 'x', x: 999, y: -5, w: 10, h: 10, font: 'comic', rotate: 45, align: 'up' },
        { kind: 'image' }, null] } });
    assert.equal(odd.snap, 1);
    assert.equal(odd.sheets.portrait.length, 1);
    const b = odd.sheets.portrait[0];
    assert.deepEqual([b.x, b.y, b.font, b.rotate, b.align], [P.w - 10, 0, 'sans', 0, 'left']);
    assert.deepEqual(odd.sheets.landscape, []);
    assert.throws(() => G.parseDesign('{}'));
});

test('pageRule: the printed page is the label, no margin', () => {
    assert.equal(G.pageRule('portrait'), '@page { size: 101.6mm 152.4mm; margin: 0; }');
    assert.equal(G.pageRule('landscape'), '@page { size: 152.4mm 101.6mm; margin: 0; }');
});

/* ---- the page ------------------------------------------------------------ */
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

test('page loads label.js and has both designers built from the stocks', () => {
    assert.match(html, /<script src="label\.js"><\/script>/);
    assert.match(html, /Object\.keys\(G\.STOCKS\)/);
    assert.match(html, /<style id="pageRule">/);
});

test('display.json declares the tile and points at this page', () => {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'display.json'), 'utf8'));
    for (const k of ['id', 'name', 'icon', 'group', 'subGroup', 'kind', 'class', 'app', 'description'])
        assert.ok(typeof m[k] === 'string' && m[k].trim(), `display.json lacks ${k}`);
    assert.equal(m.name, 'LABEL');
    assert.equal(m.kind, 'web');
    assert.equal(m.app, 'APK:Softapps/STATIONARY/STATIONARY.LABEL/index.html');
});

test('control bar reads the shared palette, with off-disk fallbacks', () => {
    assert.match(html, /<link rel="stylesheet" href="\/FrontEnd\/shared\/apk-palette\.css">/);
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
    const root = css.match(/:root\s*\{([^}]*)\}/)[1];
    for (const role of ['surface', 'surface-raised', 'text', 'border', 'accent', 'on-accent'])
        assert.match(root, new RegExp(`var\\(--${role}, `), `--${role} not read from the palette`);
});
