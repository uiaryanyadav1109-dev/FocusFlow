/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './popup.html', './dashboard.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: 'var(--background)',
        surface: 'var(--surface)',
        elevated: 'var(--surface-elevated)',
        sidebar: 'var(--sidebar)',
        ink: {
          950: '#09090B', // Matte near-black background
          900: '#111215', // Deep graphite surface
          850: '#141519', // Charcoal card background
          800: '#1B1D22', // Elevated graphite surface
          700: '#272A32', // Crisp graphite border
          600: '#3B3F4A', // Interactive border / secondary
          500: '#7B818E', // Tertiary / muted text
          400: '#9399A6', // Secondary text
          300: '#A8ADB8', // Body text
          200: '#D4D6DC', // High-contrast silver text
          100: '#F5F5F7', // Primary soft white text
        },
        brand: {
          violet: '#8B5CF6',
          indigo: '#6366F1',
          lavender: '#C4B5FD',
          cyan: '#06B6D4',
          teal: '#14B8A6',
          emerald: '#10B981',
          mint: '#34D399',
          amber: '#F59E0B',
          rose: '#F43F5E',
        },
        focus: '#E4E4E7',
        nudge: '#F59E0B',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
        serif: ['Instrument Serif', 'Georgia', 'serif'],
      },
      backgroundImage: {
        'radial-glow': 'radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.15) 0%, transparent 70%)',
        'radial-emerald': 'radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.15) 0%, transparent 65%)',
        'gradient-glass': 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%)',
        'gradient-brand': 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #EC4899 100%)',
        'gradient-focus': 'linear-gradient(135deg, #10B981 0%, #14B8A6 50%, #06B6D4 100%)',
        'gradient-amber': 'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)',
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'glass-sm': '0 4px 16px 0 rgba(0, 0, 0, 0.25)',
        glow: '0 0 25px -5px rgba(16, 185, 129, 0.3)',
        'glow-indigo': '0 0 30px -5px rgba(99, 102, 241, 0.35)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
};
