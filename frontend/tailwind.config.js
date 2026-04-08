/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          deep: '#0a2e36',
          ocean: '#0f766e',
          sun: '#f59e0b',
          mist: '#ecfeff',
        },
      },
      fontFamily: {
        display: ['Poppins', 'ui-sans-serif', 'system-ui'],
        body: ['Mulish', 'ui-sans-serif', 'system-ui'],
      },
      boxShadow: {
        panel: '0 20px 60px rgba(8, 34, 39, 0.18)',
      },
    },
  },
  plugins: [],
};
