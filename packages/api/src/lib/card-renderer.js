import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fontPath = join(__dirname, '../assets/inter-400.woff');
if (!existsSync(fontPath)) {
  throw new Error(`Font file missing: ${fontPath} — run "npm run copy-font" first`);
}
const _buf = readFileSync(fontPath);
const fontData = _buf.buffer.slice(_buf.byteOffset, _buf.byteOffset + _buf.byteLength);

export function truncate(str, max) {
  if (!str) return '';
  return str.length <= max ? str : str.slice(0, max - 1) + '…';
}

export function buildElement(data) {
  const title = truncate(
    data.city_name ? `${data.title} — ${data.city_name}` : data.title,
    50
  );
  const counter = data.days_count > 0
    ? {
        type: 'div',
        props: {
          style: { color: '#e74c3c', fontSize: '96px', fontWeight: '900', lineHeight: '1', marginBottom: '12px' },
          children: `${data.days_count} GÜNDÜR`,
        },
      }
    : {
        type: 'div',
        props: {
          style: { color: '#e74c3c', fontSize: '64px', fontWeight: '900', lineHeight: '1', marginBottom: '12px' },
          children: 'BUGÜN BİLDİRİLDİ',
        },
      };

  return {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        background: '#1a1a2e',
        padding: '48px',
        fontFamily: 'Inter',
      },
      children: [
        {
          type: 'div',
          props: {
            style: { display: 'flex', alignItems: 'center', gap: '12px' },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    width: '36px', height: '36px', background: '#e74c3c',
                    borderRadius: '50%', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: '22px', color: '#fff', fontWeight: '900',
                  },
                  children: '!',
                },
              },
              {
                type: 'span',
                props: {
                  style: { color: '#aaaaaa', fontSize: '18px', letterSpacing: '3px' },
                  children: 'BASKANA İLET',
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: { display: 'flex', flexDirection: 'column' },
            children: [
              {
                type: 'div',
                props: {
                  style: { color: '#ffffff', fontSize: '48px', fontWeight: '700', lineHeight: '1.2', marginBottom: '16px' },
                  children: title,
                },
              },
              counter,
              {
                type: 'div',
                props: {
                  style: { color: '#888888', fontSize: '26px' },
                  children: `çözülmedi · ${data.total_reporters ?? 1} kişi bildirdi`,
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
            children: [
              {
                type: 'span',
                props: {
                  style: { color: '#555555', fontSize: '20px' },
                  children: data.location_text ? `📍 ${truncate(data.location_text, 35)}` : '',
                },
              },
              {
                type: 'span',
                props: {
                  style: { color: '#555555', fontSize: '20px' },
                  children: data.twitter_handle ? `@${data.twitter_handle}` : '',
                },
              },
            ],
          },
        },
      ],
    },
  };
}

export async function renderCard(data) {
  const svg = await satori(buildElement(data), {
    width: 1200,
    height: 630,
    fonts: [{ name: 'Inter', data: fontData, weight: 400, style: 'normal' }],
  });
  const resvg = new Resvg(svg);
  return Buffer.from(resvg.render().asPng());
}
