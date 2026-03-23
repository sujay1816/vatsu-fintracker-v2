/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Outfit', 'sans-serif'],
        body: ['Manrope', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        bg: {
          base: '#060912',
          surface: '#0C1120',
          card: '#101828',
          elevated: '#141E30',
          border: 'rgba(255,255,255,0.07)',
        },
        cyan: {
          400: '#22D3EE',
          500: '#06B6D4',
          glow: 'rgba(6,182,212,0.15)',
        },
        violet: {
          400: '#A78BFA',
          500: '#8B5CF6',
          glow: 'rgba(139,92,246,0.15)',
        },
        emerald: {
          400: '#34D399',
          500: '#10B981',
          glow: 'rgba(16,185,129,0.12)',
        },
        amber: {
          400: '#FCD34D',
          500: '#F59E0B',
          glow: 'rgba(245,158,11,0.12)',
        },
        rose: {
          400: '#FB7185',
          500: '#F43F5E',
          glow: 'rgba(244,63,94,0.12)',
        },
        ink: {
          100: '#F1F5F9',
          200: '#CBD5E1',
          400: '#94A3B8',
          600: '#475569',
          800: '#1E293B',
        },
      },
      backgroundImage: {
        'glow-cyan': 'radial-gradient(ellipse at 50% 0%, rgba(6,182,212,0.15) 0%, transparent 70%)',
        'glow-violet': 'radial-gradient(ellipse at 50% 0%, rgba(139,92,246,0.12) 0%, transparent 70%)',
        'mesh': 'radial-gradient(at 40% 20%, hsla(210,100%,10%,1) 0px, transparent 50%), radial-gradient(at 80% 0%, hsla(189,100%,10%,1) 0px, transparent 50%), radial-gradient(at 0% 50%, hsla(270,100%,8%,1) 0px, transparent 50%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'count-up': 'countUp 0.6s ease-out',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseGlow: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.5' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
        'card-hover': '0 4px 16px rgba(0,0,0,0.5)',
        'glow-cyan': '0 0 20px rgba(6,182,212,0.25)',
        'glow-violet': '0 0 20px rgba(139,92,246,0.2)',
        'glow-emerald': '0 0 20px rgba(16,185,129,0.2)',
      },
    },
  },
  plugins: [],
}
