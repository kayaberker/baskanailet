import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import GoogleButton from './GoogleButton';
import { supabase } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { signInWithOAuth: vi.fn() },
  },
}));

const mockSignInWithOAuth = supabase.auth.signInWithOAuth as ReturnType<typeof vi.fn>;

describe('GoogleButton', () => {
  beforeEach(() => {
    mockSignInWithOAuth.mockReset();
    mockSignInWithOAuth.mockResolvedValue({ error: null });
  });

  it('"Google ile Giriş Yap" metni render olur', () => {
    render(<GoogleButton onError={vi.fn()} />);
    expect(screen.getByText('Google ile Giriş Yap')).toBeInTheDocument();
  });

  it('tıklanınca signInWithOAuth çağrılır', async () => {
    render(<GoogleButton onError={vi.fn()} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() =>
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: expect.stringContaining('/login') },
      })
    );
  });

  it('OAuth hatasında onError çağrılır', async () => {
    mockSignInWithOAuth.mockResolvedValueOnce({ error: new Error('oauth_fail') });
    const onError = vi.fn();
    render(<GoogleButton onError={onError} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Google ile giriş başarısız, tekrar deneyin'));
  });
});
