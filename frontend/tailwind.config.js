/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,ts}'],
  theme: {
    extend: {
      colors: {
        navy: { 900: '#0f1117', 800: '#1a1d2e', 700: '#23273b' },
        accent: { 500: '#6366f1', 400: '#818cf8' },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
