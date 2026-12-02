/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Warm neutrals
        cream: {
          50: '#FDFBF7',
          100: '#F9F6F0',
          200: '#F2ECE1',
          300: '#E8DEC8',
        },
        stone: {
          50: '#FAF9F6',
          100: '#F5F5F0',
          200: '#E6E4DC',
          300: '#D5D2C7',
          400: '#A8A497',
          500: '#7B776B',
          600: '#5A564C',
          700: '#3E3B33',
          800: '#2A2823',
          900: '#1C1B18',
          950: '#141311',
        },
        // Dark Anchors
        charcoal: {
          50: '#F4F5F6',
          100: '#E5E7EB',
          700: '#2F343B',
          800: '#1F242A',
          900: '#16191E',
          950: '#0E1115',
        },
        // Muted Accents
        gold: {
          400: '#E5C07B',
          500: '#D4A353',
          600: '#B88632',
          700: '#946B23',
        },
        olive: {
          500: '#708238',
          600: '#556B2F',
          700: '#425324',
        },
        teal: {
          500: '#317873',
          600: '#24605C',
          700: '#1B4744',
        },
        // Semantic table status colors (warm & earthy)
        tableFree: "#2E5A44",       // Warm forest / sage green
        tableOccupied: "#A35C29",   // Warm amber terracotta
        tableBill: "#9B3838",       // Deep muted rust red
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
