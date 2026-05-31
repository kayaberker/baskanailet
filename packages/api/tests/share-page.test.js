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
  // HTML attribute/content contexts must escape the tag
  expect(html).toContain('&lt;script&gt;');
  // The <title> element must not contain a raw <script> open tag
  expect(html).not.toMatch(/<title>[^<]*<script>/);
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

test('XSS koruması: cardUrl içindeki tırnak kaçırılır', () => {
  const maliciousUrl = 'http://example.com/card.png" onclick="alert(1)';
  const html = renderSharePage(sampleData, maliciousUrl);
  // HTML attribute context must escape quotes — raw attribute injection must not appear
  expect(html).not.toMatch(/content="[^"]*" onclick=/);
  expect(html).not.toMatch(/src="[^"]*" onclick=/);
  // The escaped form must be present in HTML
  expect(html).toContain('&quot; onclick=');
});

test('location_text olmadığında sadece reporter count gösterilir', () => {
  const html = renderSharePage({ ...sampleData, location_text: null }, CARD_URL);
  expect(html).toContain('14 kişi bildirdi');
  expect(html).not.toMatch(/· +kişi/);
});
