// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* The label maker's geometry, as pure functions, so it can be tested without a page.
 *
 * A classic script: in the browser it puts `LabelGeom` on `window` for index.html;
 * under Node (`node --test`) it is a CommonJS module. Nothing in here touches the DOM.
 *
 * EVERY LENGTH IS IN MILLIMETRES — position, size and the text's height alike —
 * so a printed label lands on the stock's own millimetres (house rule: CAD in mm).
 * A 4 × 6 in label is 101.6 × 152.4 mm.
 *
 * Box kinds: text, line, rect, image (a data URI), code128 and qr — the encoders below draw
 * SVG bars / modules in mm, and test/label.test.js scans them back with zxing-cpp (and OpenCV for QR).
 */
(function (root) {
    'use strict';

    const IN = 25.4;
    const round = (v) => Math.round(v * 1000) / 1000;   // keep mm tidy (no 152.39999999999998)
    const STOCKS = {
        portrait:  { id: 'portrait',  name: '4 × 6 in portrait',  w: round(4 * IN), h: round(6 * IN) },
        landscape: { id: 'landscape', name: '6 × 4 in landscape', w: round(6 * IN), h: round(4 * IN) },
    };
    const SNAPS = [0, 0.5, 1, 2.5, 5];       // mm; 0 = free
    const MIN_W = 3, MIN_H = 3;              // a box never shrinks below this (mm)
    const PX_PER_MM = 96 / 25.4;             // CSS px are defined as 1/96 in
    const PT_PER_MM = 72 / 25.4;
    const ROTATIONS = [0, 90, 180, 270];
    const FONTS = ['sans', 'serif', 'mono'];
    const ALIGNS = ['left', 'center', 'right'];
    const VALIGNS = ['top', 'middle', 'bottom'];

    function snap(mm, step) {
        const s = Number(step);
        if (!s) return round(mm);
        return round(Math.round(mm / s) * s);
    }

    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

    /* Keep a box wholly on the stock: shrink it to fit first, then slide it in. */
    function clampBox(box, stock) {
        const w = clamp(box.w, MIN_W, stock.w);
        const h = clamp(box.h, MIN_H, stock.h);
        return { ...box, w: round(w), h: round(h),
                 x: round(clamp(box.x, 0, stock.w - w)), y: round(clamp(box.y, 0, stock.h - h)) };
    }

    /* Move from where the drag STARTED (`start`), by the pointer's travel in mm,
       so a slow drag on a coarse snap still moves (re-rounding each step never would). */
    function moveBox(start, dxMm, dyMm, step, stock) {
        const w = start.w, h = start.h;
        const x = clamp(snap(start.x + dxMm, step), 0, stock.w - w);
        const y = clamp(snap(start.y + dyMm, step), 0, stock.h - h);
        return { ...start, x: round(x), y: round(y) };
    }

    /* Resize from the drag's start by a handle: any of n s e w ne nw se sw.
       The opposite edge stays put; the moving edge snaps and stays on the stock. */
    function resizeBox(start, handle, dxMm, dyMm, step, stock) {
        let left = start.x, top = start.y, right = start.x + start.w, bottom = start.y + start.h;
        if (handle.includes('e')) right  = clamp(snap(right + dxMm, step), left + MIN_W, stock.w);
        if (handle.includes('w')) left   = clamp(snap(left + dxMm, step), 0, right - MIN_W);
        if (handle.includes('s')) bottom = clamp(snap(bottom + dyMm, step), top + MIN_H, stock.h);
        if (handle.includes('n')) top    = clamp(snap(top + dyMm, step), 0, bottom - MIN_H);
        return { ...start, x: round(left), y: round(top), w: round(right - left), h: round(bottom - top) };
    }

    /* Turn a box with its text: going from upright to sideways (or back) swaps
       width and height about the box's centre, so the words keep their room. */
    function rotateBox(box, deg, stock) {
        const sideways = (r) => r === 90 || r === 270;
        let b = { ...box, rotate: deg };
        if (sideways(deg) !== sideways(box.rotate)) {
            const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
            b = { ...b, w: box.h, h: box.w, x: cx - box.h / 2, y: cy - box.w / 2 };
        }
        return clampBox(b, stock);
    }

    /* The zoom at which both labels sit side by side in `availPx` of width. */
    function fitZoom(availPx, gapPx) {
        const mm = STOCKS.portrait.w + STOCKS.landscape.w;
        const z = (availPx - gapPx) / (mm * PX_PER_MM);
        return Math.max(0.5, Math.min(3, Math.floor(z * 20) / 20));
    }

    /* Pointer travel on screen → mm on the stock, at the designer's zoom. */
    function pxToMm(px, zoom) { return px / PX_PER_MM / (Number(zoom) || 1); }
    function mmToPt(mm) { return round(mm * PT_PER_MM); }

    let seq = 0;
    function newId() { seq += 1; return 't' + Date.now().toString(36) + seq.toString(36); }

    /* A fresh text box, centred on `at` (mm) when given, else near the top-left. */
    function newText(stock, at, text) {
        const w = Math.min(60, stock.w), h = 12;
        const x = at ? at.x - w / 2 : 5, y = at ? at.y - h / 2 : 5;
        return clampBox({ id: newId(), kind: 'text', text: text || 'Text', x, y, w, h,
                          size: 6, font: 'sans', bold: false, italic: false,
                          align: 'left', valign: 'middle', rotate: 0, border: false }, stock);
    }

    /* A fresh box of another kind, the same move / size / clamp as text.
       line   — a rule across its box's long side, `stroke` mm thick
       rect   — an outline (`stroke` mm, 0 = none), optionally filled black, `radius` mm corners
       image  — a local picture kept in the design as a data URI, fitted contain / cover / fill
       code128 — a Code 128 barcode of `text`, with the text printed under it when `human`
       qr     — a QR code of `text` (UTF-8, any length the level holds), error correction `ec` */
    const FITS = ['contain', 'cover', 'fill'];
    const KINDS = ['text', 'line', 'rect', 'image', 'code128', 'qr'];
    function newBox(kind, stock, at, extra) {
        if (kind === 'text') return newText(stock, at, extra && extra.text);
        const dims = { line: [50, 3], rect: [40, 25], image: [40, 30], code128: [60, 20], qr: [30, 30] }[kind];
        if (!dims) throw new Error('unknown box kind: ' + kind);
        const w = Math.min(dims[0], stock.w), h = Math.min(dims[1], stock.h);
        const x = at ? at.x - w / 2 : 5, y = at ? at.y - h / 2 : 5;
        const base = { id: newId(), kind, x, y, w, h, rotate: 0 };
        const own = {
            line: { stroke: 0.5 },
            rect: { stroke: 0.5, fill: false, radius: 0 },
            image: { src: '', fit: 'contain' },
            code128: { text: '12345678', human: true, size: 3 },
            qr: { text: 'https://apk.audio', ec: 'M' },
        }[kind];
        return clampBox({ ...base, ...own, ...(extra || {}) }, stock);
    }

    /* ---- Code 128 (ISO/IEC 15417) ---------------------------------------------
       Each symbol is three bars and three spaces, 11 modules wide (the stop is 13),
       written here as its six (seven) widths. Index = the symbol's value. */
    const C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 ' +
        '221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 ' +
        '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 ' +
        '212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 ' +
        '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 ' +
        '231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
        '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 ' +
        '112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 ' +
        '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
        '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 ' +
        '114131 311141 411131 211412 211214 211232 2331112').split(' ');
    const C128_START_B = 104, C128_START_C = 105, C128_CODE_B = 100, C128_CODE_C = 99, C128_STOP = 106;
    const C128_QUIET = 10;                    // modules of white each side (the standard's minimum)

    /* The symbol values for `text`: start, data, check, stop. Code set B carries
       printable ASCII (space … ~); runs of digits switch to set C, two digits a
       symbol: at the start for 4+ digits, mid-text for 6+, at the end for 4+. */
    function code128Values(text) {
        const s = String(text);
        if (!s.length) throw new Error('Code 128 needs at least one character');
        for (const ch of s) {
            const c = ch.codePointAt(0);
            if (c < 32 || c > 126) throw new Error(`Code 128 here takes printable ASCII; "${ch}" is not`);
        }
        const isDigit = (i) => s.charCodeAt(i) >= 48 && s.charCodeAt(i) <= 57;
        const run = (i) => { let n = 0; while (i + n < s.length && isDigit(i + n)) n++; return n; };
        const vals = [];
        let set, i = 0;
        const d0 = run(0);
        if (d0 >= 4 || (d0 === 2 && s.length === 2)) { set = 'C'; vals.push(C128_START_C); }
        else { set = 'B'; vals.push(C128_START_B); }
        while (i < s.length) {
            if (set === 'C') {
                if (run(i) >= 2) { vals.push(Number(s.substr(i, 2))); i += 2; continue; }
                set = 'B'; vals.push(C128_CODE_B);
                continue;
            }
            const d = run(i);
            if (d >= 6 || (d >= 4 && i + d === s.length)) {
                if (d % 2) { vals.push(s.charCodeAt(i) - 32); i += 1; }   // odd run: one digit in B first
                set = 'C'; vals.push(C128_CODE_C);
                continue;
            }
            vals.push(s.charCodeAt(i) - 32); i += 1;
        }
        let sum = vals[0];
        for (let k = 1; k < vals.length; k++) sum += vals[k] * k;
        vals.push(sum % 103, C128_STOP);
        return vals;
    }

    /* The bars of `text` in modules: [{ x, w }], x from the symbol's left edge
       (the quiet zone is the renderer's), and the symbol's width in modules. */
    function code128Bars(text) {
        const bars = [];
        let x = 0;
        for (const v of code128Values(text)) {
            const widths = C128[v];
            for (let k = 0; k < widths.length; k++) {
                const w = Number(widths[k]);
                if (k % 2 === 0) bars.push({ x, w });
                x += w;
            }
        }
        return { bars, modules: x };
    }

    const xmlEscape = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

    /* A Code 128 as SVG markup, `wMm` × `hMm`, every length in mm: the quiet zone
       inside the width, bars full height, or over the text when `human`.
       Returns { svg, module } — module is one module's width in mm. */
    function code128Svg(text, wMm, hMm, opts) {
        const o = opts || {};
        const { bars, modules } = code128Bars(text);
        const module = wMm / (modules + 2 * C128_QUIET);
        const size = o.human ? Math.min(Number(o.size) || 3, hMm * 0.5) : 0;
        const barH = Math.max(0, hMm - (o.human ? size * 1.2 : 0));
        const r = (v) => round(v);
        let body = '';
        for (const b of bars) body += `<rect x="${r((C128_QUIET + b.x) * module)}" y="0" width="${r(b.w * module)}" height="${r(barH)}"/>`;
        if (o.human) body += `<text x="${r(wMm / 2)}" y="${r(hMm - size * 0.15)}" font-size="${r(size)}" text-anchor="middle" font-family="${xmlEscape(o.font || 'monospace')}">${xmlEscape(text)}</text>`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${r(wMm)}mm" height="${r(hMm)}mm" viewBox="0 0 ${r(wMm)} ${r(hMm)}" shape-rendering="crispEdges" fill="#000">${body}</svg>`;
        return { svg, module: r(module) };
    }

    /* ---- QR code (ISO/IEC 18004) ---------------------------------------------
       Byte mode (UTF-8), error correction L / M / Q / H, versions 1–40 — the
       smallest version that holds the data at the chosen level — and the mask
       with the lowest penalty. Pure: qrMatrix returns the modules as rows of
       booleans; qrSvg draws them in mm with the 4-module quiet zone inside the box.
       test/label.test.js scans the result back with zxing-cpp and OpenCV. */
    const QR_EC = ['L', 'M', 'Q', 'H'];
    const QR_EC_BITS = { L: 1, M: 0, Q: 3, H: 2 };
    const QR_QUIET = 4;
    // ECC codewords per block and number of blocks, by level then version (index 0 unused)
    const QR_ECC_PER_BLOCK = {
        L: [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        M: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
        Q: [0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        H: [0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    };
    const QR_BLOCKS = {
        L: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
        M: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
        Q: [0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
        H: [0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
    };

    /* Modules that carry codewords (data + ECC) in a symbol of version `v`. */
    function qrRawModules(v) {
        let n = (16 * v + 128) * v + 64;
        if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; }
        return n;
    }
    function qrDataCodewords(v, ec) { return Math.floor(qrRawModules(v) / 8) - QR_ECC_PER_BLOCK[ec][v] * QR_BLOCKS[ec][v]; }
    function qrAlignment(v) {
        if (v === 1) return [];
        const n = Math.floor(v / 7) + 2, size = v * 4 + 17;
        const step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
        const out = [6];
        for (let p = size - 7; out.length < n; p -= step) out.splice(1, 0, p);
        return out;
    }

    // GF(256), polynomial x^8 + x^4 + x^3 + x^2 + 1
    function gfMul(x, y) {
        let z = 0;
        for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
        return z;
    }
    function rsDivisor(degree) {
        const r = new Array(degree).fill(0); r[degree - 1] = 1;
        let root = 1;
        for (let i = 0; i < degree; i++) {
            for (let j = 0; j < degree; j++) { r[j] = gfMul(r[j], root); if (j + 1 < degree) r[j] ^= r[j + 1]; }
            root = gfMul(root, 0x02);
        }
        return r;
    }
    function rsRemainder(data, divisor) {
        const r = divisor.map(() => 0);
        for (const b of data) {
            const f = b ^ r.shift(); r.push(0);
            divisor.forEach((c, i) => { r[i] ^= gfMul(c, f); });
        }
        return r;
    }

    function utf8(text) {
        const s = String(text);
        if (typeof TextEncoder === 'function') return Array.from(new TextEncoder().encode(s));
        return Array.from(unescape(encodeURIComponent(s)), (c) => c.charCodeAt(0));
    }

    /* The data codewords (mode, count, bytes, terminator, pad) and the version. */
    function qrCodewords(text, ec) {
        if (!QR_EC.includes(ec)) throw new Error('QR error correction is L, M, Q or H');
        const bytes = utf8(text);
        if (!bytes.length) throw new Error('A QR code needs at least one character');
        let v = 1;
        for (; v <= 40; v++) if (4 + (v <= 9 ? 8 : 16) + 8 * bytes.length <= qrDataCodewords(v, ec) * 8) break;
        if (v > 40) throw new Error(`Too much for a QR code at level ${ec}: ${bytes.length} bytes`);
        const bits = [];
        const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
        put(0b0100, 4); put(bytes.length, v <= 9 ? 8 : 16);
        for (const b of bytes) put(b, 8);
        const cap = qrDataCodewords(v, ec) * 8;
        put(0, Math.min(4, cap - bits.length));
        put(0, (8 - bits.length % 8) % 8);
        for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
        const words = [];
        for (let i = 0; i < bits.length; i += 8) words.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
        return { version: v, words };
    }

    /* Split into blocks, add each block's Reed–Solomon ECC, interleave. */
    function qrInterleave(words, v, ec) {
        const nb = QR_BLOCKS[ec][v], eccLen = QR_ECC_PER_BLOCK[ec][v];
        const raw = Math.floor(qrRawModules(v) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
        const div = rsDivisor(eccLen), blocks = [];
        for (let i = 0, k = 0; i < nb; i++) {
            const dat = words.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
            k += dat.length;
            const ecc = rsRemainder(dat, div);
            if (i < nShort) dat.push(0);
            blocks.push(dat.concat(ecc));
        }
        const out = [];
        for (let i = 0; i < blocks[0].length; i++)
            blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort) out.push(b[i]); });
        return out;
    }

    const QR_MASKS = [
        (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
        (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
        (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
    ];

    /* The 15 format bits for a level and mask, BCH-protected and XOR-masked. */
    function qrFormatBits(ec, mask) {
        const data = (QR_EC_BITS[ec] << 3) | mask;
        let rem = data;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        return ((data << 10) | rem) ^ 0x5412;
    }
    function qrVersionBits(v) {
        let rem = v;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        return (v << 12) | rem;
    }

    /* The penalty of a finished matrix (the standard's four rules). */
    function qrPenalty(m) {
        const n = m.length;
        let p = 0, dark = 0;
        const runs = (get) => {
            for (let a = 0; a < n; a++) {
                let run = 1;
                const line = [];
                for (let b = 0; b < n; b++) line.push(get(a, b));
                for (let b = 1; b <= n; b++) {
                    if (b < n && line[b] === line[b - 1]) { run++; continue; }
                    if (run >= 5) p += run - 2;
                    run = 1;
                }
                // 1:1:3:1:1 finder look-alikes with four light modules on one side
                for (let b = 0; b + 6 < n; b++) {
                    if (!(line[b] && !line[b + 1] && line[b + 2] && line[b + 3] && line[b + 4] && !line[b + 5] && line[b + 6])) continue;
                    const lightBefore = b >= 4 && !line[b - 1] && !line[b - 2] && !line[b - 3] && !line[b - 4];
                    const lightAfter = b + 10 < n && !line[b + 7] && !line[b + 8] && !line[b + 9] && !line[b + 10];
                    if (lightBefore || lightAfter) p += 40;
                }
            }
        };
        runs((y, x) => m[y][x]);
        runs((x, y) => m[y][x]);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            if (m[y][x]) dark++;
            if (y + 1 < n && x + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
        }
        p += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
        return p;
    }

    /* The symbol for `text` at level `ec` (default M): { version, size, mask, modules }.
       modules[y][x] is true for a dark module. `mask` forces one (0–7) instead of the best. */
    function qrMatrix(text, ec, forceMask) {
        const level = ec || 'M';
        const { version: v, words } = qrCodewords(text, level);
        const size = v * 4 + 17;
        const m = Array.from({ length: size }, () => new Array(size).fill(false));
        const fn = Array.from({ length: size }, () => new Array(size).fill(false));
        const set = (x, y, dark) => { m[y][x] = !!dark; fn[y][x] = true; };
        for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
        for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]])
            for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
                const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
                if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
            }
        const al = qrAlignment(v), last = al.length - 1;
        al.forEach((ay, i) => al.forEach((ax, j) => {
            if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
            for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }));
        const drawFormat = (mask) => {
            const f = qrFormatBits(level, mask), bit = (i) => (f >>> i) & 1;
            for (let i = 0; i <= 5; i++) set(8, i, bit(i));
            set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
            for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
            for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
            for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
            set(8, size - 8, true);                                   // the dark module
        };
        drawFormat(0);                                                // reserve the format areas
        if (v >= 7) {
            const vb = qrVersionBits(v);
            for (let i = 0; i < 18; i++) {
                const a = size - 11 + i % 3, b = Math.floor(i / 3), dark = (vb >>> i) & 1;
                set(a, b, dark); set(b, a, dark);
            }
        }
        const data = qrInterleave(words, v, level);
        let i = 0;
        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            const upward = ((right + 1) & 2) === 0;
            for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
                const x = right - j, y = upward ? size - 1 - vert : vert;
                if (fn[y][x] || i >= data.length * 8) continue;
                m[y][x] = ((data[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
                i++;
            }
        }
        const applyMask = (k) => {
            for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && QR_MASKS[k](x, y)) m[y][x] = !m[y][x];
        };
        let mask = Number.isInteger(forceMask) ? forceMask : -1;
        if (mask < 0) {
            let best = Infinity;
            for (let k = 0; k < 8; k++) {
                applyMask(k); drawFormat(k);
                const pen = qrPenalty(m);
                if (pen < best) { best = pen; mask = k; }
                applyMask(k);                                         // XOR again: undone
            }
        }
        applyMask(mask); drawFormat(mask);
        return { version: v, size, mask, ec: level, modules: m };
    }

    /* A QR code as SVG markup, `wMm` × `hMm`: a square symbol (quiet zone included)
       as large as the box's short side, centred. Each row's dark runs are one path
       segment, in module units scaled to mm. Returns { svg, module, version, size }. */
    function qrSvg(text, wMm, hMm, opts) {
        const o = opts || {};
        const q = qrMatrix(text, o.ec || 'M');
        const side = Math.min(wMm, hMm), module = side / (q.size + 2 * QR_QUIET);
        const r = (v) => round(v);
        let d = '';
        q.modules.forEach((row, y) => {
            for (let x = 0; x < q.size; x++) {
                if (!row[x]) continue;
                let n = 1;
                while (x + n < q.size && row[x + n]) n++;
                d += `M${x + QR_QUIET} ${y + QR_QUIET}h${n}v1h-${n}z`;
                x += n - 1;
            }
        });
        const ox = r((wMm - side) / 2), oy = r((hMm - side) / 2);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${r(wMm)}mm" height="${r(hMm)}mm" viewBox="0 0 ${r(wMm)} ${r(hMm)}" shape-rendering="crispEdges">` +
            `<path fill="#000" transform="translate(${ox} ${oy}) scale(${module})" d="${d}"/></svg>`;
        return { svg, module: r(module), version: q.version, size: q.size };
    }

    function emptyDesign() {
        return { app: 'STATIONARY.LABEL', version: 1, snap: 1,
                 sheets: { portrait: [], landscape: [] } };
    }

    /* Accept a saved design, keeping only what this page understands, every box on its stock. */
    function parseBox(b, stock) {
        if (!b || !KINDS.includes(b.kind)) return null;
        const num = (v, d, lo, hi) => { const n = Number(v); return clamp(Number.isFinite(n) ? n : d, lo, hi); };
        const base = { id: String(b.id || newId()), kind: b.kind,
                       x: Number(b.x) || 0, y: Number(b.y) || 0,
                       w: Number(b.w) || 20, h: Number(b.h) || 10,
                       rotate: ROTATIONS.includes(Number(b.rotate)) ? Number(b.rotate) : 0 };
        let own;
        switch (b.kind) {
            case 'text': own = {
                text: String(b.text ?? ''),
                size: clamp(Number(b.size) || 6, 0.5, 150),
                font: FONTS.includes(b.font) ? b.font : 'sans',
                bold: !!b.bold, italic: !!b.italic,
                align: ALIGNS.includes(b.align) ? b.align : 'left',
                valign: VALIGNS.includes(b.valign) ? b.valign : 'middle',
                border: !!b.border };
                // the key order a fresh text box has, so a design round-trips unchanged
                return clampBox({ id: base.id, kind: 'text', text: own.text, x: base.x, y: base.y, w: base.w, h: base.h,
                                  size: own.size, font: own.font, bold: own.bold, italic: own.italic,
                                  align: own.align, valign: own.valign, rotate: base.rotate, border: own.border }, stock);
            case 'line': own = { rotate: 0, stroke: num(b.stroke, 0.5, 0.1, 20) }; break;
            case 'rect': own = { rotate: 0, stroke: num(b.stroke, 0.5, 0, 20), fill: !!b.fill, radius: num(b.radius, 0, 0, 50) }; break;
            case 'image':
                if (typeof b.src !== 'string' || !/^data:image\/[a-z0-9.+-]+[;,]/i.test(b.src)) return null;
                own = { src: b.src, fit: FITS.includes(b.fit) ? b.fit : 'contain' }; break;
            case 'code128': own = { text: String(b.text ?? ''), human: b.human !== false, size: num(b.size, 3, 0.5, 50) }; break;
            case 'qr': own = { rotate: 0, text: String(b.text ?? ''), ec: QR_EC.includes(b.ec) ? b.ec : 'M' }; break;
        }
        return clampBox({ ...base, ...own }, stock);
    }

    function parseDesign(input) {
        const d = typeof input === 'string' ? JSON.parse(input) : input;
        if (!d || typeof d !== 'object' || !d.sheets) throw new Error('not a LABEL design');
        const out = emptyDesign();
        out.snap = SNAPS.includes(Number(d.snap)) ? Number(d.snap) : 1;
        for (const id of Object.keys(STOCKS)) {
            const list = Array.isArray(d.sheets[id]) ? d.sheets[id] : [];
            out.sheets[id] = list.map(b => parseBox(b, STOCKS[id])).filter(Boolean);
        }
        return out;
    }

    /* The print rule for one stock: the page IS the label, no margin. */
    function pageRule(stockId) {
        const s = STOCKS[stockId];
        return `@page { size: ${round(s.w)}mm ${round(s.h)}mm; margin: 0; }`;
    }

    const api = { STOCKS, SNAPS, MIN_W, MIN_H, PX_PER_MM, ROTATIONS, FONTS, ALIGNS, VALIGNS, FITS, KINDS,
                  C128, C128_QUIET, code128Values, code128Bars, code128Svg,
                  QR_EC, QR_QUIET, qrDataCodewords, qrFormatBits, qrVersionBits, qrMatrix, qrSvg,
                  snap, clampBox, moveBox, resizeBox, rotateBox, fitZoom, pxToMm, mmToPt, newText, newBox, emptyDesign,
                  parseDesign, pageRule };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.LabelGeom = api;
})(this);
