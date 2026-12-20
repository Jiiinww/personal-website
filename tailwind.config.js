// Tailwind for the homepage, built with the site (it used to be the Play CDN, compiled in the visitor's
// browser by a 400 KB script that held up the first paint). Same version as that CDN (3.4.17), same config.
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './index.tsx', './App.tsx', './constants.ts', './components/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#FF4D4D',
        'background-light': '#F9F7F2',
        'background-dark': '#121212',
        'text-light': '#000000',
        'text-dark': '#ffffff',
      },
      fontFamily: {
        display: ['Inter', 'sans-serif'],
        mono: ['Space Mono', 'monospace'],
        honk: ['Honk', 'system-ui'],
        shadows: ['Shadows Into Light', 'cursive'],
        orbitron: ['Orbitron', 'sans-serif'],
      },
      // mouse:hover:… only where there is a pointer that can leave again. On a phone a plain hover: stays on after a tap.
      screens: {
        mouse: { raw: '(hover: hover)' },
      },
      spacing: {
        128: '32rem',
      },
    },
  },
};
