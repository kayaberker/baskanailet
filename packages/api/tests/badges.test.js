import { shouldAwardBadge } from '../src/services/badges.js';

test('ilk bildirimiyle İlk Adım rozeti verilir', () => {
  const badge = { trigger_type: 'count', trigger_value: { field: 'report_count', value: 1 } };
  expect(shouldAwardBadge(badge, { report_count: 1 })).toBe(true);
});

test('1. bildirimiyle 10-bildirim rozeti verilmez', () => {
  const badge = { trigger_type: 'count', trigger_value: { field: 'report_count', value: 10 } };
  expect(shouldAwardBadge(badge, { report_count: 1 })).toBe(false);
});

test('10. bildirimiyle Aktif Üye rozeti verilir', () => {
  const badge = { trigger_type: 'count', trigger_value: { field: 'report_count', value: 10 } };
  expect(shouldAwardBadge(badge, { report_count: 10 })).toBe(true);
});

test('50 destekli bildirimde Trend Sorun rozeti verilir', () => {
  const badge = { trigger_type: 'impact', trigger_value: { field: 'support_count', value: 50 } };
  expect(shouldAwardBadge(badge, { support_count: 50 })).toBe(true);
});

test('report_resolved eventinde Çözüme Ulaştı rozeti verilir', () => {
  const badge = { trigger_type: 'action', trigger_value: { event: 'report_resolved' } };
  expect(shouldAwardBadge(badge, { event: 'report_resolved' })).toBe(true);
});

test('yanlış event rozet vermez', () => {
  const badge = { trigger_type: 'action', trigger_value: { event: 'report_resolved' } };
  expect(shouldAwardBadge(badge, { event: 'other_event' })).toBe(false);
});
