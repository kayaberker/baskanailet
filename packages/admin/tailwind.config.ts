import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#4f8ef7', dark: '#3a70d4' },
        danger: '#e74c3c',
        success: '#4fc97a',
      },
    },
  },
  plugins: [],
} satisfies Config;
