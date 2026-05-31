import { renderSharePage } from '../src/templates/share-page.js';

const sampleData = {
  title: 'Yol çökmesi',
  location_text: 'Atatürk Cad.',
  days_count: 23,
  city_name: 'Adana',
  total_reporters: 14,
  twitter_handle: null,
};

const CARD_URL = 'http://localhost:3000/reports/abc-123/card.png';

test('og:image meta tag ve card URL içerir', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain('og:image');
  expect(html).toContain(CARD_URL);
});

test('twitter:card summary_large_image içerir', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain('summary_large_image');
});

test('days_count > 0 iken "gündür" yazar', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain('gündür');
});

test('days_count = 0 iken "bugün bildirildi" yazar', () => {
  const html = renderSharePage({ ...sampleData, days_count: 0 }, CARD_URL);
  expect(html).toContain('bugün bildirildi');
});

test('XSS koruması: title içindeki < kaçırılır', () => {
  const data = { ...sampleData, title: '<script>alert("xss")</script>' };
  const html = renderSharePage(data, CARD_URL);
  expect(html).not.toContain('<script>alert');
  expect(html).toContain('&lt;script&gt;');
});

test('XSS koruması: cardUrl JSON.stringify ile embed edilir', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain(JSON.stringify(CARD_URL));
});

test('twitter:image meta tag içerir', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain('twitter:image');
  expect(html).toContain(CARD_URL);
});
