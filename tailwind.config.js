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
        gold: {
          DEFAULT: 'var(--gold)',
          hover: 'var(--gold-hover)',
          soft: 'var(--gold-soft)',
          border: 'var(--gold-border)',
          foreground: 'var(--gold-foreground)',
        },
        sage: {
          DEFAULT: 'var(--sage)',
          soft: 'var(--sage-soft)',
          border: 'var(--sage-border)',
        },
        terracotta: {
          DEFAULT: 'var(--terracotta)',
          soft: 'var(--terracotta-soft)',
          border: 'var(--terracotta-border)',
        },
        roseDust: {
          DEFAULT: 'var(--rose-dust)',
          soft: 'var(--rose-dust-soft)',
          border: 'var(--rose-dust-border)',
        },
        lavenderMuted: {
          DEFAULT: 'var(--lavender-muted)',
          soft: 'var(--lavender-muted-soft)',
          border: 'var(--lavender-muted-border)',
        },
        sand: {
          DEFAULT: 'var(--sand)',
          soft: 'var(--sand-soft)',
          border: 'var(--sand-border)',
        },
        tealMuted: {
          DEFAULT: 'var(--teal-muted)',
          soft: 'var(--teal-muted-soft)',
          border: 'var(--teal-muted-border)',
        },
        copper: {
          DEFAULT: 'var(--copper)',
          soft: 'var(--copper-soft)',
          border: 'var(--copper-border)',
        },
        platinum: 'var(--platinum)',
        ink: {
          950: '#000000', // Pure black
          900: '#090909', // Near black
          850: '#141414', // Deep graphite
          800: '#202020', // Charcoal
          700: '#303030', // Mid graphite
          600: '#454545', // Border / secondary
          500: '#767676', // Muted gray
          400: '#A6A6A6', // Silver
          300: '#D0D0D0', // Light silver
          200: '#E5E5E5', // Soft silver
          100: '#F5F5F5', // Off-white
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
        'radial-glow': 'radial-gradient(circle at 50% 0%, var(--gold-glow) 0%, transparent 70%)',
        'radial-emerald': 'radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.15) 0%, transparent 65%)',
        'gradient-glass': 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%)',
        'gradient-brand': 'linear-gradient(135deg, var(--gold) 0%, var(--primary) 100%)',
        'gradient-focus': 'linear-gradient(135deg, #10B981 0%, #34D399 100%)',
        'gradient-amber': 'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)',
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'glass-sm': '0 4px 16px 0 rgba(0, 0, 0, 0.25)',
        glow: '0 0 25px -5px rgba(16, 185, 129, 0.3)',
        'glow-gold': '0 0 30px -5px var(--gold-glow)',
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
