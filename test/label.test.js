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
        { kind: 'image' /* no picture: nothing to keep */ }, { kind: 'barcode-ish' }, null] } });
    assert.equal(odd.snap, 1);
    assert.equal(odd.sheets.portrait.length, 1);
    const b = odd.sheets.portrait[0];
    assert.deepEqual([b.x, b.y, b.font, b.rotate, b.align], [P.w - 10, 0, 'sans', 0, 'left']);
    assert.deepEqual(odd.sheets.landscape, []);
    assert.throws(() => G.parseDesign('{}'));
});

/* ---- the other kinds (ROAD-3632) ------------------------------------------ */
test('newBox: line, rect, image and code128 boxes sit on the stock with their own fields', () => {
    for (const kind of ['line', 'rect', 'image', 'code128']) {
        const b = G.newBox(kind, P, { x: 100, y: 150 });
        assert.equal(b.kind, kind);
        assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= P.w && b.y + b.h <= P.h, `${kind} off the stock`);
    }
    assert.equal(G.newBox('line', P).stroke, 0.5);
    assert.deepEqual([G.newBox('rect', P).fill, G.newBox('rect', P).radius], [false, 0]);
    assert.equal(G.newBox('code128', P).human, true);
    assert.equal(G.newBox('text', P, null, { text: 'Hi' }).text, 'Hi');
    assert.deepEqual([G.newBox('qr', P).ec, G.newBox('qr', P).w, G.newBox('qr', P).h], ['M', 30, 30]);
    assert.throws(() => G.newBox('pdf417', P));
});

test('parseDesign: keeps every kind, clamps its numbers, drops an image that is not a data URI', () => {
    const d = G.emptyDesign();
    const img = G.newBox('image', L, null, { src: 'data:image/png;base64,iVBORw0KGgo=' });
    d.sheets.landscape.push(G.newBox('line', L), G.newBox('rect', L), img, G.newBox('code128', L, null, { text: 'ABC-123' }),
                           G.newBox('qr', L, null, { text: 'https://apk.audio/ü', ec: 'H' }));
    assert.deepEqual(G.parseDesign(JSON.stringify(d)), d);
    const odd = G.parseDesign({ sheets: { portrait: [
        { kind: 'line', x: 0, y: 0, w: 50, h: 3, stroke: 999, rotate: 90 },
        { kind: 'rect', x: 0, y: 0, w: 20, h: 20, stroke: -1, radius: 'x' },
        { kind: 'image', src: 'javascript:alert(1)' },
        { kind: 'image', src: 'https://example.com/a.png' },
        { kind: 'code128', text: 42, human: false, size: 0 },
        { kind: 'qr', text: 7, ec: 'X', rotate: 90, x: 0, y: 0, w: 20, h: 20 },
    ] } }).sheets.portrait;
    assert.deepEqual(odd.map(b => b.kind), ['line', 'rect', 'code128', 'qr']);
    assert.deepEqual([odd[3].text, odd[3].ec, odd[3].rotate], ['7', 'M', 0], 'a QR is never turned; unknown level → M');
    assert.deepEqual([odd[0].stroke, odd[0].rotate], [20, 0], 'a line is never turned; stroke capped');
    assert.deepEqual([odd[1].stroke, odd[1].radius], [0, 0]);
    assert.deepEqual([odd[2].text, odd[2].human, odd[2].size], ['42', false, 0.5]);
});

test('Code 128 table: 107 symbols, each 3 bars + 3 spaces in 11 modules (stop 13), all distinct', () => {
    assert.equal(G.C128.length, 107);
    G.C128.forEach((p, v) => {
        const sum = [...p].reduce((a, c) => a + Number(c), 0);
        assert.equal(sum, v === 106 ? 13 : 11, `symbol ${v} is ${sum} modules`);
        assert.equal(p.length, v === 106 ? 7 : 6);
    });
    assert.equal(new Set(G.C128).size, 107);
});

test('code128Values: start, sets B and C, check digit, stop', () => {
    // 104 + 48·1 + 42·2 + 42·3 + 17·4 + 18·5 + 19·6 + 35·7 = 879; 879 mod 103 = 55
    assert.deepEqual(G.code128Values('PJJ123C'), [104, 48, 42, 42, 17, 18, 19, 35, 55, 106]);
    // set C from the start: 105 + 12 + 34·2 = 185; mod 103 = 82
    assert.deepEqual(G.code128Values('1234'), [105, 12, 34, 82, 106]);
    // odd digit run: pairs in C, the last digit after Code B (100): 1315 mod 103 = 79
    assert.deepEqual(G.code128Values('123456789'), [105, 12, 34, 56, 78, 100, 25, 79, 106]);
    // six digits mid-text switch to C (99) and back to B (100)
    assert.deepEqual(G.code128Values('AB12345678CD'), [104, 33, 34, 99, 12, 34, 56, 78, 100, 35, 36, 90, 106]);
    // four digits at the end switch; four in the middle do not
    assert.deepEqual(G.code128Values('X1234'), [104, 56, 99, 12, 34, 15, 106]);
    assert.ok(!G.code128Values('X1234Y').includes(99));
    assert.throws(() => G.code128Values(''), /at least one/);
    assert.throws(() => G.code128Values('tab\there'), /printable ASCII/);
    assert.throws(() => G.code128Values('café'), /printable ASCII/);
});

test('code128Svg: bars in mm across the box, quiet zones inside it, text under when asked', () => {
    const { bars, modules } = G.code128Bars('1234');
    assert.equal(modules, 11 * 4 + 13);
    const { svg, module } = G.code128Svg('1234', 60, 20, { human: true, size: 3 });
    assert.equal(module, Math.round(60 / (modules + 20) * 1000) / 1000);
    assert.equal((svg.match(/<rect /g) || []).length, bars.length);
    assert.match(svg, /width="60mm" height="20mm" viewBox="0 0 60 20"/);
    assert.match(svg, /<text [^>]*>1234<\/text>/);
    const first = Number(svg.match(/<rect x="([\d.]+)"/)[1]);
    assert.ok(Math.abs(first - 10 * module) < 0.002, 'ten modules of quiet zone before the first bar');
    assert.doesNotMatch(G.code128Svg('<&>', 60, 20, { human: true }).svg, /<&>/, 'text is escaped');
    assert.doesNotMatch(G.code128Svg('1234', 60, 20, {}).svg, /<text/);
});

/* The real check: the bars, rasterised, scan back as the text typed. The decoder is
   zxing-cpp (zxing-wasm), vendored by the sibling CAPTURE.Scan softapp — independent of
   this encoder's table. Skipped when that softapp is not checked out beside this one. */
const ZX = path.join(ROOT, '..', '..', 'CAPTURE', 'CAPTURE.Scan', 'vendor', 'zxing-wasm-3.1.5');
test('Code 128 scans as the text typed (zxing-cpp)', { skip: !fs.existsSync(path.join(ZX, 'zxing_reader.wasm')) && 'CAPTURE.Scan vendor/zxing-wasm-3.1.5 not checked out' }, async () => {
    const vm = require('node:vm');
    const ctx = { console, WebAssembly, URL, TextDecoder, TextEncoder, setTimeout, Uint8ClampedArray };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(ZX, 'zxing-reader.iife.js'), 'utf8'), ctx);
    ctx.ZXingWASM.prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync(path.join(ZX, 'zxing_reader.wasm')) }, fireImmediately: true });
    const raster = (text, px) => {
        const { bars, modules } = G.code128Bars(text);
        const q = G.C128_QUIET, w = (modules + 2 * q) * px, h = 30, data = new Uint8ClampedArray(w * h * 4).fill(255);
        for (const b of bars)
            for (let x = (q + b.x) * px; x < (q + b.x + b.w) * px; x++)
                for (let y = 0; y < h; y++) { const o = (y * w + x) * 4; data[o] = data[o + 1] = data[o + 2] = 0; }
        return { data, width: w, height: h, colorSpace: 'srgb' };
    };
    for (const t of ['PJJ123C', '1234', '123456789', 'A', 'Hello, World!', 'AB12345678CD', 'X1234', '~ {|}`', '00', 'SN 0042-7']) {
        const got = await ctx.ZXingWASM.readBarcodes(raster(t, 2), { formats: ['Code128'], tryHarder: true });
        assert.deepEqual(Array.from(got, r => [r.format, r.text]), [['Code128', t]], `${t} did not scan as itself`);   // Array.from: got is the vm realm's
    }
});

/* ---- QR code (ROAD-3678) ------------------------------------------------- */
test('QR capacities: data codewords at the corners of the standard\'s table', () => {
    assert.deepEqual(['L', 'M', 'Q', 'H'].map(e => G.qrDataCodewords(1, e)), [19, 16, 13, 9]);
    assert.deepEqual(['L', 'M', 'Q', 'H'].map(e => G.qrDataCodewords(40, e)), [2956, 2334, 1666, 1276]);
    assert.equal(G.qrDataCodewords(7, 'M'), 124);
});

test('QR format and version bits: the standard\'s own examples', () => {
    assert.equal(G.qrFormatBits('M', 5), 0b100000011001110);   // ISO 18004 Annex C example
    assert.equal(G.qrFormatBits('L', 4), 0b110011000101111);
    assert.equal(G.qrVersionBits(7), 0x07c94);                  // Annex D example
    assert.equal(G.qrVersionBits(40), 0x28c69);
});

test('qrMatrix: the smallest version that holds the data; too much is said', () => {
    assert.equal(G.qrMatrix('A'.repeat(14), 'M').version, 1);      // 16 − 2 bytes of header
    assert.equal(G.qrMatrix('A'.repeat(15), 'M').version, 2);
    assert.equal(G.qrMatrix('https://apk.audio', 'M').size, 25);
    assert.throws(() => G.qrMatrix('', 'M'), /at least one/);
    assert.throws(() => G.qrMatrix('x'.repeat(2954), 'L'), /Too much/);
    assert.throws(() => G.qrMatrix('x', 'Z'), /L, M, Q or H/);
});

test('qrSvg: a square symbol on the short side, quiet zone inside, sized in mm', () => {
    const { svg, module, version, size } = G.qrSvg('https://apk.audio', 40, 30, { ec: 'M' });
    assert.deepEqual([version, size], [2, 25]);
    assert.equal(module, Math.round(30 / (25 + 8) * 1000) / 1000);
    assert.match(svg, /width="40mm" height="30mm" viewBox="0 0 40 30"/);
    assert.match(svg, /translate\(5 0\)/, 'centred across the long side');
    assert.match(svg, /d="M4 4h7v1h-7z/, 'finder row starts four modules in');
});

const decodableTexts = [['https://apk.audio', 'M'], ['A', 'L'], ['Bench 7 · HP 34401A · SN 3146A08123', 'Q'],
    ['ünïcødé ✓ 🎚', 'H'], ['x'.repeat(300), 'M'], ['y'.repeat(1200), 'L']];
const qrRaster = (q, px) => {
    const n = q.size + 2 * G.QR_QUIET, w = n * px, data = new Uint8ClampedArray(w * w * 4).fill(255);
    q.modules.forEach((row, y) => row.forEach((dark, x) => {
        if (!dark) return;
        for (let yy = 0; yy < px; yy++) for (let xx = 0; xx < px; xx++) {
            const o = (((y + G.QR_QUIET) * px + yy) * w + (x + G.QR_QUIET) * px + xx) * 4;
            data[o] = data[o + 1] = data[o + 2] = 0;
        }
    }));
    return { data, width: w, height: w, colorSpace: 'srgb' };
};

test('QR scans as the text typed, every level and mask (zxing-cpp)', { skip: !fs.existsSync(path.join(ZX, 'zxing_reader.wasm')) && 'CAPTURE.Scan vendor/zxing-wasm-3.1.5 not checked out' }, async () => {
    const vm = require('node:vm');
    const ctx = { console, WebAssembly, URL, TextDecoder, TextEncoder, setTimeout, Uint8ClampedArray };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(ZX, 'zxing-reader.iife.js'), 'utf8'), ctx);
    ctx.ZXingWASM.prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync(path.join(ZX, 'zxing_reader.wasm')) }, fireImmediately: true });
    const read = async (q) => Array.from(await ctx.ZXingWASM.readBarcodes(qrRaster(q, q.size > 100 ? 2 : 3), { formats: ['QRCode'], tryHarder: true }), r => [r.text, r.ecLevel]);
    for (const [t, ec] of decodableTexts) assert.deepEqual(await read(G.qrMatrix(t, ec)), [[t, ec]], `${t.slice(0, 20)} @${ec}`);
    for (let mask = 0; mask < 8; mask++) assert.deepEqual(await read(G.qrMatrix('mask ' + mask, 'Q', mask)), [['mask ' + mask, 'Q']], `mask ${mask}`);
    // every version, each filled to its last byte at each level
    for (const ec of G.QR_EC) for (let v = 1; v <= 40; v += 3) {
        const t = Array.from({ length: G.qrDataCodewords(v, ec) - (v <= 9 ? 2 : 3) }, (_, i) => String.fromCharCode(33 + (i * 7 + v) % 90)).join('');
        const q = G.qrMatrix(t, ec);
        assert.equal(q.version, v);
        assert.deepEqual(await read(q), [[t, ec]], `version ${v} @${ec}`);
    }
});

/* An independent second reader: OpenCV's QRCodeDetector, when python3 has cv2. */
const { spawnSync } = require('node:child_process');
const hasCv2 = spawnSync('python3', ['-c', 'import cv2, numpy'], { stdio: 'ignore' }).status === 0;
test('QR scans as the text typed (OpenCV QRCodeDetector)', { skip: !hasCv2 && 'python3 with cv2 + numpy not installed' }, () => {
    const jobs = decodableTexts.filter(([t]) => t.length < 400).map(([t, ec]) => ({ t, m: G.qrMatrix(t, ec).modules.map(r => r.map(Number)) }));
    const py = `
import sys, json, cv2, numpy as np
out = []
for job in json.load(sys.stdin):
    m = np.array(job['m'], dtype=np.uint8)
    img = np.pad(255 - m * 255, 4, constant_values=255).astype(np.uint8)
    text = ''
    for f in (4, 6, 8, 10):   # OpenCV's finder misses some scales (v11 at x8): any one reading counts
        text, pts, _ = cv2.QRCodeDetector().detectAndDecode(cv2.resize(img, None, fx=f, fy=f, interpolation=cv2.INTER_NEAREST))
        if text: break
    out.append(text)
print(json.dumps(out))`;
    const r = spawnSync('python3', ['-c', py], { input: JSON.stringify(jobs), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), jobs.map(j => j.t));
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
