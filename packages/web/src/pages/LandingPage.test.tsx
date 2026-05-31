import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import LandingPage from './LandingPage';
import { vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/lib/api', () => ({
  api: { getStats: vi.fn().mockResolvedValue({ total_reports: 100, resolved_count: 34, city_count: 3 }) },
}));

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function Wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={qc}><BrowserRouter>{children}</BrowserRouter></QueryClientProvider>;
}

describe('LandingPage', () => {
  it('başlık ve CTA butonu render olur', async () => {
    render(<LandingPage />, { wrapper: Wrapper });
    expect(screen.getByText(/Sesi Duyulsun/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Hemen Başla/i })).toBeInTheDocument();
  });

  it('"Nasıl Çalışır" 3 adım gösterir', () => {
    render(<LandingPage />, { wrapper: Wrapper });
    expect(screen.getByText('Fotoğraf Çek')).toBeInTheDocument();
    expect(screen.getByText('Konumu İşaretle')).toBeInTheDocument();
    expect(screen.getByText('Biz İletelim')).toBeInTheDocument();
  });
});
