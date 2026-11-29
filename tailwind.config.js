/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gunmetal: {
          950: '#07090D', // Deepest canvas
          900: '#0A0C10', // Main backdrop
          850: '#0F131A', // Card surface
          800: '#141820', // Surface panel
          700: '#1E2430', // Border highlight
          600: '#2A3242', // Metallic bevel
        },
        titanium: {
          100: '#F8FAFC',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
        },
        amber: {
          glow: '#FFB800',
          hover: '#E0A300',
          dark: '#B38100',
          dim: 'rgba(255, 184, 0, 0.12)',
        },
        status: {
          danger: '#FF3366',
          success: '#00E676',
          rare: '#8B5CF6',
        }
      },
      backgroundImage: {
        'pedestal-glow': 'radial-gradient(circle at center, rgba(42, 50, 66, 0.7) 0%, rgba(15, 19, 26, 0.85) 60%, transparent 100%)',
        'vault-glow': 'radial-gradient(ellipse at top, rgba(139, 92, 246, 0.2) 0%, rgba(10, 12, 16, 0.98) 75%)',
        'gold-shimmer': 'linear-gradient(90deg, #FFB800 0%, #FFF4B8 50%, #FFB800 100%)',
      },
      boxShadow: {
        'beveled': 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.08), 0 8px 24px -4px rgba(0, 0, 0, 0.8)',
        'beveled-gold': 'inset 0 1px 1px 0 rgba(255, 243, 176, 0.4), 0 0 25px -3px rgba(255, 184, 0, 0.35)',
        'vault-box': 'inset 0 1px 1px 0 rgba(196, 181, 253, 0.3), 0 0 35px -5px rgba(139, 92, 246, 0.3)',
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    },
  },
  plugins: [],
}