import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import HomePage from './HomePage';
import { vi } from 'vitest';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: '1', token: 'tok', cityId: 'city-1' }, loading: false }),
}));

vi.mock('@/lib/api', () => ({
  api: {
    getReports: vi.fn().mockResolvedValue({ data: [
      { id: '1', title: 'Yol çökmesi', status: 'approved', created_at: new Date(Date.now() - 86_400_000 * 5).toISOString(), support_count: 3, address_text: 'Seyhan', categories: { icon: '🚧', name: 'Altyapı', color: '#E74C3C' }, cities: { name: 'Adana' }, incidents: { report_count: 5 } },
    ]}),
    getProfile: vi.fn().mockResolvedValue({ user: { id: '1', phone: '05551234567', display_name: 'Ahmet', points: 120, level: 1, city_id: 'city-1', cities: { name: 'Adana' } }, badges: [], reports: [] }),
  },
}));

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function Wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={qc}><BrowserRouter>{children}</BrowserRouter></QueryClientProvider>;
}

describe('HomePage', () => {
  it('selamlama ve feed render olur', async () => {
    render(<HomePage />, { wrapper: Wrapper });
    expect(await screen.findByText(/Yol çökmesi/)).toBeInTheDocument();
  });
});
