import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        serif: ['"Tinos"', '"Times New Roman"', 'serif'],
      },
      colors: {
        brand: {
          DEFAULT: 'var(--sau)',
          hover: 'var(--sau2)',
        },
        surface: {
          DEFAULT: 'var(--giay)',
          canvas: 'var(--nuoc)',
          subtle: 'var(--nhat)',
        },
        ink: {
          DEFAULT: 'var(--muc)',
          muted: 'var(--mo)',
        },
        line: 'var(--ke)',
        accent: {
          gold: 'var(--vang)',
          crimson: 'var(--son)',
          teal: 'var(--xanh)',
        },
      },
    },
  },
  plugins: [],
};

export default config;
