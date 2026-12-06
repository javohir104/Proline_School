/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ProLine brend rangi (logo: #0442A7). Nomi tarixiy sabab bilan "mars" qolgan.
        mars: {
          50: '#eff5ff',
          100: '#dbe8fe',
          200: '#bfd6fe',
          300: '#93b9fd',
          400: '#6096fa',
          500: '#3574f0',
          600: '#0b55d6',
          700: '#0442a7',
          800: '#073a8a',
          900: '#0c3270',
          950: '#0a1f47',
        },
        brand: '#0442a7',
        space: {
          950: '#04070e',
          900: '#070b14',
          800: '#0d1422',
          700: '#162035',
          600: '#1f2c47',
          500: '#33425f',
          400: '#8592ab',
          300: '#b3bed2',
          200: '#d5dcea',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Satoshi', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'marquee': 'marquee 20s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      backgroundImage: {
        'mars-gradient': 'linear-gradient(135deg, #070b14 0%, #0d1422 50%, #162035 100%)',
        'mars-text': 'linear-gradient(to right, #3574f0, #6096fa, #93b9fd)',
      },
    },
  },
  plugins: [],
}
