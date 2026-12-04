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
        nirvor: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
          950: '#022C22',
        }
      },
      fontFamily: {
        sans: ['Hind Siliguri', 'Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
