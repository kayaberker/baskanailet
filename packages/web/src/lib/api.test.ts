import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFetch = vi.fn();
global.fetch = mockFetch;

// Import after mock setup
const { api } = await import('./api');

describe('api.sendOtp', () => {
  beforeEach(() => mockFetch.mockReset());

  it('POST /auth/send-otp ile telefon gönderir', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'SMS gönderildi' }),
    });

    const result = await api.sendOtp('+905551234567');
    expect(result.message).toBe('SMS gönderildi');
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/send-otp'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('API hatasında Error fırlatır', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Geçersiz numara' }),
    });

    await expect(api.sendOtp('123')).rejects.toThrow('Geçersiz numara');
  });
});
