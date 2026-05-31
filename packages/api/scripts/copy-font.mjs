import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// packages/api/scripts/ → ../../.. → repo root
const fontSrc = join(__dirname, '../../../node_modules/@fontsource/inter/files/inter-latin-ext-400-normal.woff');
// latin-ext covers Turkish characters (ğ, ş, ı, ö, ü, ç)
if (!existsSync(fontSrc)) throw new Error(`Font source not found: ${fontSrc} — run npm install first`);
const assetsDir = join(__dirname, '../src/assets');
const fontDest = join(assetsDir, 'inter-400.woff');

if (!existsSync(assetsDir)) mkdirSync(assetsDir, { recursive: true });
writeFileSync(fontDest, readFileSync(fontSrc));
console.log('Font kopyalandı:', fontDest);
