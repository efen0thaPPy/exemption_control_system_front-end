/** Renk değerleri src/index.css içindeki CSS değişkenlerinden gelir (açık + koyu tema). */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Figtree', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Familjen Grotesk"', 'Figtree', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Yüzeyler
        ground: token('ground'),
        panel: token('panel'),
        raised: token('raised'),
        line: token('line'),
        control: token('control'),
        // Metin
        ink: token('ink'),
        muted: token('muted'),
        // Marka
        primary: {
          DEFAULT: token('primary'),
          hover: token('primary-hover'),
          on: token('on-primary'),
        },
        soft: token('soft'),
        shell: token('shell'),
        overlay: token('overlay'),
        snow: token('snow'),
        brand: token('brand'),
        // Karar durumları
        ok: { DEFAULT: token('ok'), soft: token('ok-soft') },
        bad: { DEFAULT: token('bad'), soft: token('bad-soft') },
        wait: { DEFAULT: token('wait'), soft: token('wait-soft') },
      },
      borderRadius: {
        panel: '1.25rem',
      },
    },
  },
  plugins: [],
}
