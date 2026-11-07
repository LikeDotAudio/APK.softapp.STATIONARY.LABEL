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

    function emptyDesign() {
        return { app: 'STATIONARY.LABEL', version: 1, snap: 1,
                 sheets: { portrait: [], landscape: [] } };
    }

    /* Accept a saved design, keeping only what this page understands, every box on its stock. */
    function parseDesign(input) {
        const d = typeof input === 'string' ? JSON.parse(input) : input;
        if (!d || typeof d !== 'object' || !d.sheets) throw new Error('not a LABEL design');
        const out = emptyDesign();
        out.snap = SNAPS.includes(Number(d.snap)) ? Number(d.snap) : 1;
        for (const id of Object.keys(STOCKS)) {
            const list = Array.isArray(d.sheets[id]) ? d.sheets[id] : [];
            out.sheets[id] = list.filter(b => b && b.kind === 'text').map(b => clampBox({
                id: String(b.id || newId()), kind: 'text', text: String(b.text ?? ''),
                x: Number(b.x) || 0, y: Number(b.y) || 0,
                w: Number(b.w) || 20, h: Number(b.h) || 10,
                size: clamp(Number(b.size) || 6, 0.5, 150),
                font: FONTS.includes(b.font) ? b.font : 'sans',
                bold: !!b.bold, italic: !!b.italic,
                align: ALIGNS.includes(b.align) ? b.align : 'left',
                valign: VALIGNS.includes(b.valign) ? b.valign : 'middle',
                rotate: ROTATIONS.includes(Number(b.rotate)) ? Number(b.rotate) : 0,
                border: !!b.border,
            }, STOCKS[id]));
        }
        return out;
    }

    /* The print rule for one stock: the page IS the label, no margin. */
    function pageRule(stockId) {
        const s = STOCKS[stockId];
        return `@page { size: ${round(s.w)}mm ${round(s.h)}mm; margin: 0; }`;
    }

    const api = { STOCKS, SNAPS, MIN_W, MIN_H, PX_PER_MM, ROTATIONS, FONTS, ALIGNS, VALIGNS,
                  snap, clampBox, moveBox, resizeBox, rotateBox, fitZoom, pxToMm, mmToPt, newText, emptyDesign,
                  parseDesign, pageRule };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.LabelGeom = api;
})(this);
