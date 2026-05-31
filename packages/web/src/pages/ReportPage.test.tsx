import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';
import ReportPage from './ReportPage';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { token: 'tok' } }),
}));
vi.mock('@/lib/api', () => ({
  api: {
    submitReport: vi.fn().mockResolvedValue({ id: 'new-report-id' }),
    getCities: vi.fn().mockResolvedValue({ data: [] }),
  },
}));
vi.mock('react-router-dom', async (importOriginal) => {
  const mod = await importOriginal<typeof import('react-router-dom')>();
  return { ...mod, useNavigate: () => vi.fn() };
});

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe('ReportPage', () => {
  it('form alanları render olur', () => {
    render(<QueryClientProvider client={qc}><BrowserRouter><ReportPage /></BrowserRouter></QueryClientProvider>);
    expect(screen.getByPlaceholderText(/kısa başlık/i)).toBeInTheDocument();
    expect(screen.getByText('Gönder')).toBeInTheDocument();
  });
});
