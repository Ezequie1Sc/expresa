/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        cobalt: '#2563EB',
        skybrand: '#93C5FD',
        ink: '#09090B',
        paper: '#F8FAFC',
        cream: '#FEF3C7',
        deepblue: '#173A9B'
      },
      fontFamily: {
        monumental: ['Anton', 'Impact', 'sans-serif'],
        art: ['Knewave', 'cursive', 'sans-serif'],
        editorial: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        app: ['Geist', 'system-ui', '-apple-system', 'sans-serif']
      }
    }
  },
  plugins: []
};
