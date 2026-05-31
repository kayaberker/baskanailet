import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProtectedRoute } from '../components/shared/ProtectedRoute';
import { AdminRoute } from '../components/shared/AdminRoute';

vi.mock('../lib/auth', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '../lib/auth';

describe('ProtectedRoute', () => {
  it('redirects to /login when no user', () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({ user: null, loading: false });
    render(
      <MemoryRouter initialEntries={['/moderation']}>
        <ProtectedRoute><div>protected</div></ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.queryByText('protected')).toBeNull();
  });

  it('renders children when user exists', () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: 'moderator', token: 'tok' }, loading: false,
    });
    render(
      <MemoryRouter>
        <ProtectedRoute><div>protected</div></ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('protected')).toBeInTheDocument();
  });
});

describe('AdminRoute', () => {
  it('shows 403 page when moderator tries admin-only route', () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: 'moderator', token: 'tok' }, loading: false,
    });
    render(
      <MemoryRouter>
        <AdminRoute><div>admin content</div></AdminRoute>
      </MemoryRouter>
    );
    expect(screen.queryByText('admin content')).toBeNull();
    expect(screen.getAllByText(/403|yetkisiz/i).length).toBeGreaterThan(0);
  });

  it('renders children when admin', () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: 'admin', token: 'tok' }, loading: false,
    });
    render(
      <MemoryRouter>
        <AdminRoute><div>admin content</div></AdminRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('admin content')).toBeInTheDocument();
  });
});
