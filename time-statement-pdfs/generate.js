#!/usr/bin/env node
/*
 * Generates the static monthly PDFs used by ../time-statement.html.
 *
 *   node widgets/time-statement-pdfs/generate.js [outDir] [firstYear] [lastYear]
 *   defaults: ./time-statement-pdfs-out 2025 2029
 *
 * It runs the widget's own PDF generator (so widget and PDFs can never drift apart)
 * once per language and writes <outDir>/<lang>/Time-Statement_YYYY-MM.pdf (de, en, fr, es).
 * Copy the whole output folder (time-statement-pdfs-out) to the root of the GitHub Pages repo that the widget
 * points at (PDF_DEFAULT_BASE in time-statement.html, or the ?pdfbase= URL parameter).
 * Every month is generated as a complete month: the clock is set to the year after the
 * last year. Re-run it (and commit the result) when the range no longer covers today.
 */
const fs = require('fs');
const path = require('path');

const outDir = path.resolve(process.argv[2] || 'time-statement-pdfs-out');
const first = Number(process.argv[3] || 2025);
const last = Number(process.argv[4] || 2029);
const html = fs.readFileSync(path.join(__dirname, '..', 'time-statement.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/g)[1].replace(/<\/?script>/g, '');

const LANGS = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR', es: 'es-ES' };
let count = 0;
for (const [dir, locale] of Object.entries(LANGS)) {
    Object.defineProperty(globalThis, 'navigator', { value: { language: locale }, configurable: true });
    globalThis.document = { documentElement: { style: { setProperty() {} } }, addEventListener() {}, getElementById() { return {}; }, querySelectorAll() { return []; } };
    globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
    globalThis.location = { search: '', href: 'https://example.invalid/time-statement.html' };
    globalThis.window = { __TS_NOW: (last + 1) + '-01-01T12:00:00' };
    const make = new Function(script + '\n;return statementPdf;');
    const statementPdf = make();
    const out = path.join(outDir, dir);
    fs.mkdirSync(out, { recursive: true });
    for (let y = first; y <= last; y++) {
        for (let m = 0; m < 12; m++) {
            const name = 'Time-Statement_' + y + '-' + String(m + 1).padStart(2, '0') + '.pdf';
            fs.writeFileSync(path.join(out, name), Buffer.from(statementPdf(y, m)));
            count++;
        }
    }
}
console.log('Wrote ' + count + ' PDFs to ' + outDir);
