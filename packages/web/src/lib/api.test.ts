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

describe('api.linkPhone', () => {
  beforeEach(() => mockFetch.mockReset());

  it('PATCH /auth/link-phone çağrısı yapar', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const result = await api.linkPhone('token-abc', '+905551234567', '123456');
    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/link-phone'),
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('API hatasında Error fırlatır', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Bu numara başka bir hesaba kayıtlı' }),
    });

    await expect(api.linkPhone('token-abc', '+905551234567', '000000')).rejects.toThrow(
      'Bu numara başka bir hesaba kayıtlı'
    );
  });
});
