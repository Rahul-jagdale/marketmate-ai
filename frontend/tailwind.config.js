/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        accent: { DEFAULT: '#E76F51', dark: '#C6533A', soft: '#FCE9E1' },
        ink: { DEFAULT: '#302923', muted: '#81756D' },
        line: '#EEE5DB',
        surface: '#FBF7F1',
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
      boxShadow: {
        card: '0 2px 8px rgba(62,43,32,0.035), 0 1px 2px rgba(62,43,32,0.035)',
        pop: '0 18px 48px rgba(62,43,32,0.16)',
        soft: '0 12px 32px rgba(62,43,32,0.07)',
      },
    },
  },
  plugins: [],
};
