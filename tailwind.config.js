/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // v4 allowed any number as opacity; v3 needs these declared
      opacity: { 8: '0.08', 12: '0.12', 14: '0.14', 15: '0.15', 35: '0.35', 85: '0.85', 94: '0.94' },
    },
  },
  plugins: [],
};
