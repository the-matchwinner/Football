/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f7fa',
          100: '#e4e9f2',
          200: '#cbd5e8',
          300: '#a3b7d9',
          400: '#7292c4',
          500: '#4e73ad',
          600: '#3b5a8f',
          700: '#304875',
          800: '#2b3f62',
          900: '#1b263b', // Deep sleek dark blue
        },
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
