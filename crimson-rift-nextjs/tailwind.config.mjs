/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './src/app/**/*.{js,jsx,mdx}',
    './src/components/**/*.{js,jsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        pagebg: '#f6f8f9',
        slatehead: '#383e47',
        darkink: '#1c1220',
        crimson: '#e11d48',
        ember: '#ff6b35',
        goldcta: '#f2c94c',
        riftemerald: '#10b981',
        rareblue: '#0284c7',
        epicpurple: '#7c3aed'
      }
    }
  },
  plugins: []
};

export default config;
