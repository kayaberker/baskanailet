import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: '#e74c3c',
        dark: { DEFAULT: '#1a1a2e', card: '#12122a', border: '#2a2a4a' },
      },
    },
  },
  plugins: [],
} satisfies Config;
