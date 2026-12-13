/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bkash: {
          DEFAULT: '#E2136E',
          hover: '#C70F5E',
          light: '#FDF2F7',
          dark: '#9F0B4C',
        },
        nagad: {
          DEFAULT: '#F7931E',
          hover: '#E07E0D',
          light: '#FFF7ED',
          dark: '#B45309',
        },
        rocket: {
          DEFAULT: '#8C3494',
          hover: '#73257B',
          light: '#FAF5FF',
          dark: '#581C87',
        },
        upay: {
          DEFAULT: '#005696',
          hover: '#004275',
          light: '#EFF6FF',
          dark: '#1E3A8A',
        },
        brand: {
          navy: '#0B1E3F',
          deep: '#07142B',
          electric: '#0077FF',
          hover: '#0062D6',
          light: '#E6F3FF',
          border: '#B8DCFF',
        },
        nirvor: {
          50: '#E6F3FF',
          100: '#CCE6FF',
          200: '#99CCFF',
          500: '#0077FF',
          600: '#0062D6',
          700: '#004EAD',
          800: '#0F2E5F',
          900: '#0B1E3F',
          950: '#07142B',
        }
      },
      fontFamily: {
        sans: ['Hind Siliguri', 'Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
