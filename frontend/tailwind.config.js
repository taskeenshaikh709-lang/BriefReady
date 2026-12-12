/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: '#F3F3F1',
        surface: '#FFFFFF',
        ink: '#171717',
        muted: '#777777',
        hairline: '#E8E8E8',
        obsidian: '#111111',
        graphite: '#525252',
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 24px 60px -24px rgba(17, 17, 17, 0.08)',
        card: '0 8px 30px -12px rgba(17, 17, 17, 0.06)',
      },
    },
  },
  plugins: [],
}
