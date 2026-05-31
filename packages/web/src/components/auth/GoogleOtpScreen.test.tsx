import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import GoogleOtpScreen from './GoogleOtpScreen';
import { api } from '@/lib/api';

vi.mock('@/lib/api', () => ({ api: { linkPhone: vi.fn() } }));
const mockLinkPhone = api.linkPhone as ReturnType<typeof vi.fn>;

const defaultProps = {
  phone: '+905551234567',
  googleToken: 'google-supabase-token',
  onLinked: vi.fn(),
  onBack: vi.fn(),
};

describe('GoogleOtpScreen', () => {
  beforeEach(() => {
    mockLinkPhone.mockReset();
    defaultProps.onLinked = vi.fn();
    defaultProps.onBack = vi.fn();
  });

  it('telefon numarasını gösterir ve kod boşken gönder butonu devre dışıdır', () => {
    render(<GoogleOtpScreen {...defaultProps} />);
    expect(screen.getByText(/\+905551234567/)).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: /Devam Et/i });
    expect(submitBtn).toBeDisabled();
  });

  it('6 haneli kod girildiğinde api.linkPhone doğru argümanlarla çağrılır', async () => {
    mockLinkPhone.mockResolvedValue({ success: true, token: 'backend-token-123' });
    render(<GoogleOtpScreen {...defaultProps} />);

    const input = screen.getByPlaceholderText('6 haneli kod');
    fireEvent.change(input, { target: { value: '123456' } });

    const submitBtn = screen.getByRole('button', { name: /Devam Et/i });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);

    await waitFor(() =>
      expect(mockLinkPhone).toHaveBeenCalledWith(
        defaultProps.googleToken,
        defaultProps.phone,
        '123456'
      )
    );
  });

  it('başarılı bağlamada onLinked token ile çağrılır', async () => {
    mockLinkPhone.mockResolvedValue({ success: true, token: 'backend-token-abc' });
    render(<GoogleOtpScreen {...defaultProps} />);

    const input = screen.getByPlaceholderText('6 haneli kod');
    fireEvent.change(input, { target: { value: '654321' } });
    fireEvent.click(screen.getByRole('button', { name: /Devam Et/i }));

    await waitFor(() =>
      expect(defaultProps.onLinked).toHaveBeenCalledWith('backend-token-abc')
    );
  });

  it('api.linkPhone hata fırlatınca hata mesajı gösterilir', async () => {
    mockLinkPhone.mockRejectedValue(new Error('Geçersiz veya süresi dolmuş kod'));
    render(<GoogleOtpScreen {...defaultProps} />);

    const input = screen.getByPlaceholderText('6 haneli kod');
    fireEvent.change(input, { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: /Devam Et/i }));

    await waitFor(() =>
      expect(screen.getByText('Geçersiz veya süresi dolmuş kod')).toBeInTheDocument()
    );
    expect(defaultProps.onLinked).not.toHaveBeenCalled();
  });
});
