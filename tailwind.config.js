/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: 'rgb(var(--rgb-ivory) / <alpha-value>)',
        cream: 'rgb(var(--rgb-cream) / <alpha-value>)',
        'dusty-rose': 'rgb(var(--rgb-dusty-rose) / <alpha-value>)',
        champagne: 'rgb(var(--rgb-champagne) / <alpha-value>)',
        sage: 'rgb(var(--rgb-sage) / <alpha-value>)',
        espresso: 'rgb(var(--rgb-espresso) / <alpha-value>)',
        'warm-grey': 'rgb(var(--rgb-warm-grey) / <alpha-value>)',
      },
      fontFamily: {
        serif: ['"Playfair Display"', '"Cormorant Garamond"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        sans: ['Inter', '"DM Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 4px 20px -2px rgba(71, 59, 54, 0.06), 0 1px 4px -1px rgba(71, 59, 54, 0.04)',
        'editorial-lg': '0 12px 32px -4px rgba(71, 59, 54, 0.08), 0 4px 10px -2px rgba(71, 59, 54, 0.04)',
      },
      borderRadius: {
        editorial: '14px',
      },
    },
  },
  plugins: [],
};
