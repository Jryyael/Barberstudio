/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: '#09090B',
        graphite: '#121216',
        surface: '#18181D',
        hairline: '#27272A',
        gold: {
          DEFAULT: '#D4AF37',
          light: '#F3E5AB',
          dark: '#AA7C11',
        },
        ivory: '#F5EFE0',
        silver: '#E4E4E7',
        ash: '#A1A1AA',
      },
      fontFamily: {
        display: ['"Cinzel"', '"Oswald"', 'serif'],
        heading: ['"Oswald"', '"Cinzel"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 28px -5px rgba(212, 175, 55, 0.35)',
        'gold-sm': '0 0 16px -4px rgba(212, 175, 55, 0.25)',
        marble: '0 0 28px -6px rgba(243, 229, 171, 0.22)',
        monolith: '0 20px 46px -12px rgba(0, 0, 0, 0.9)',
      },
    },
  },
  plugins: [],
};
