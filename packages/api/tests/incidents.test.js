import { findNearbyIncident, DUPLICATE_RADIUS_METERS } from '../src/services/incidents.js';

test('50m mesafe eşik değeri doğru tanımlanmış', () => {
  expect(DUPLICATE_RADIUS_METERS).toBe(50);
});

test('aynı konum + kategori eşleşme döner', () => {
  const existingIncidents = [
    { id: 'inc-1', lat: 41.0369, lng: 28.9850, category_id: 'cat-1', status: 'open' }
  ];
  // ~33m north
  const result = findNearbyIncident(existingIncidents, 41.0372, 28.9850, 'cat-1');
  expect(result).not.toBeNull();
  expect(result.id).toBe('inc-1');
});

test('farklı kategori eşleşmez', () => {
  const existingIncidents = [
    { id: 'inc-1', lat: 41.0369, lng: 28.9850, category_id: 'cat-1', status: 'open' }
  ];
  const result = findNearbyIncident(existingIncidents, 41.0369, 28.9850, 'cat-2');
  expect(result).toBeNull();
});

test('100m uzakta eşleşmez', () => {
  const existingIncidents = [
    { id: 'inc-1', lat: 41.0369, lng: 28.9850, category_id: 'cat-1', status: 'open' }
  ];
  // ~100m north
  const result = findNearbyIncident(existingIncidents, 41.0378, 28.9850, 'cat-1');
  expect(result).toBeNull();
});

test('resolved incident eşleşmez', () => {
  const existingIncidents = [
    { id: 'inc-1', lat: 41.0369, lng: 28.9850, category_id: 'cat-1', status: 'resolved' }
  ];
  const result = findNearbyIncident(existingIncidents, 41.0369, 28.9850, 'cat-1');
  expect(result).toBeNull();
});
