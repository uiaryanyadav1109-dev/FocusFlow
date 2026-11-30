/** @type {import('tailwindcss').Config} */
export default {
  content: ['./popup.html', './dashboard.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0B0E12',
          900: '#10141A',
          800: '#161B22',
          700: '#1E242D',
          600: '#2A323D',
          500: '#3A4452',
          400: '#6B7686',
          300: '#9AA4B2',
          200: '#C5CCD6',
          100: '#E6EAF0',
        },
        focus: '#10B981',
        nudge: '#F59E0B',
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Georgia', 'Iowan Old Style', 'Palatino Linotype', 'serif'],
      },
    },
  },
  plugins: [],
};
