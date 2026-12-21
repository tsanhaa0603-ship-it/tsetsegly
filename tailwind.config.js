/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FAF7F2',
        gold: {
          light: '#F4EBD3',
          mid: '#C9A961',
          dark: '#8A6E2F',
        },
        ink: '#1A1A1A',
        forest: '#17392B', // логоны ногоон
        // Админ хэсэг
        leaf: { 50: '#F3F5EF', 100: '#E3EADF', 600: '#4B6B57', 900: '#22352A', 950: '#18241D' },
        petal: '#B4466A',
      },
      fontFamily: {
        playfair: ['"Playfair Display"', 'serif'],
        cormorant: ['"Cormorant Garamond"', 'serif'],
        caveat: ['"Caveat"', 'cursive'],
      },
    },
  },
  plugins: [],
}
