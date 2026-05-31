import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  Marker: () => null,
  Popup: () => null,
  useMap: () => ({ setView: vi.fn() }),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { token: 'tok', cityId: 'city-1' } }),
}));

vi.mock('@/lib/api', () => ({
  api: {
    getMapReports: vi.fn().mockResolvedValue({ data: [] }),
    getCities: vi.fn().mockResolvedValue({ data: [{ id: 'city-1', name: 'Adana', is_active: true }] }),
  },
}));

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import MapPage from './MapPage';

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe('MapPage', () => {
  it('harita container render olur', () => {
    render(<QueryClientProvider client={qc}><BrowserRouter><MapPage /></BrowserRouter></QueryClientProvider>);
    expect(screen.getByTestId('map')).toBeInTheDocument();
  });
});
