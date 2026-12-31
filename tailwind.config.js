/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    screens:{
      sm:'350px',
      md:'768px',
      lg:'1024px',
      xl:'1280px',
      '2xl':'1536px',
    },
    colors:{
      night:'#06140f',
      pitch:'#1c6b35',
      white:'#f4f7ee',
      orange:'#fb9718',
    },
    fontFamily:{
      body: ['Barlow', 'sans-serif'],
      display: ['"Barlow Condensed"', 'Impact', 'sans-serif'],
    }
  },
  plugins: [],
}

