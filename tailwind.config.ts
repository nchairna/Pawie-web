import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#FFFFFF',
        foreground: '#000000',
        border: '#E5E5E5', // Faint gray for lines/outlines
        'border-light': '#F5F5F5', // Even fainter gray
      },
      fontFamily: {
        sans: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
      },
      fontWeight: {
        light: '300',
        normal: '400',
        medium: '500',
        // No bold (600+) or heavier weights
      },
      borderRadius: {
        full: '9999px', // Fully rounded corners
      },
    },
  },
  plugins: [],
}

export default config


